<?php
/**
 * Plugin Name: QualiPulse Speaker Network
 * Description: Backend for the Speaker Network registration form. Saves each registration, emails the team, sends a confirmation, and adds a Speakers list with CSV export.
 * Version: 1.1.0
 * Author: QualiPulse
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

define( 'QPSN_NOTIFY', 'reachus@qualipulse.tech' );
define( 'QPSN_THANKS', 'https://qualipulse.tech/speaker-network/thanks/' );
define( 'QPSN_CONSENT_VERSION', 'v1 2026-12-06' );

function qpsn_fields() {
	return array(
		'sn_name'          => 'Name',
		'sn_email'         => 'Email',
		'sn_country'       => 'Country',
		'sn_country_other' => 'Country (typed)',
		'sn_linkedin'      => 'LinkedIn',
		'sn_role'          => 'Role',
		'sn_company'       => 'Company',
		'sn_areas'         => 'Areas of expertise',
		'sn_topics'        => 'Talk ideas',
		'sn_experience'    => 'Speaking experience',
		'sn_paid'          => 'Paid or unpaid',
		'sn_regions'       => 'Where they can speak',
		'sn_regions_other' => 'Other places',
		'sn_talk_link'     => 'Past talk or slides',
	);
}

add_action( 'init', function () {
	register_post_type( 'qp_speaker', array(
		'labels'          => array(
			'name'          => 'Speakers',
			'singular_name' => 'Speaker',
			'menu_name'     => 'Speakers',
			'all_items'     => 'All speakers',
			'edit_item'     => 'Speaker',
			'search_items'  => 'Search speakers',
			'not_found'     => 'No registrations yet.',
		),
		'public'          => false,
		'show_ui'         => true,
		'show_in_menu'    => true,
		'show_in_rest'    => false,
		'menu_icon'       => 'dashicons-megaphone',
		'menu_position'   => 26,
		'supports'        => array( 'title' ),
		'capability_type' => 'post',
		'capabilities'    => array( 'create_posts' => 'do_not_allow' ),
		'map_meta_cap'    => true,
		'has_archive'     => false,
		'rewrite'         => false,
	) );
} );

/* ---------- Front end handler ---------- */

add_action( 'wp_ajax_nopriv_qp_speaker_register', 'qpsn_handle' );
add_action( 'wp_ajax_qp_speaker_register', 'qpsn_handle' );

function qpsn_fail( $msg, $code = 400 ) {
	wp_send_json_error( array( 'message' => $msg ), $code );
}

function qpsn_client_key() {
	$ip = '';
	if ( ! empty( $_SERVER['HTTP_X_FORWARDED_FOR'] ) ) {
		$parts = explode( ',', sanitize_text_field( wp_unslash( $_SERVER['HTTP_X_FORWARDED_FOR'] ) ) );
		$ip    = trim( $parts[0] );
	} elseif ( ! empty( $_SERVER['REMOTE_ADDR'] ) ) {
		$ip = sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) );
	}
	return 'qpsn_' . md5( $ip . wp_salt() );
}

function qpsn_handle() {
	$key   = qpsn_client_key();
	$count = (int) get_transient( $key );
	if ( $count >= 6 ) {
		qpsn_fail( 'Too many attempts. Please try again later.', 429 );
	}
	set_transient( $key, $count + 1, HOUR_IN_SECONDS );

	$raw = ( isset( $_POST['form_fields'] ) && is_array( $_POST['form_fields'] ) ) ? wp_unslash( $_POST['form_fields'] ) : array();
	$d   = array();
	foreach ( array_keys( qpsn_fields() ) as $k ) {
		$v = isset( $raw[ $k ] ) ? $raw[ $k ] : '';
		if ( is_array( $v ) ) {
			$v = implode( ', ', array_map( 'sanitize_text_field', $v ) );
		}
		$v = ( 'sn_topics' === $k ) ? sanitize_textarea_field( (string) $v ) : sanitize_text_field( (string) $v );
		$d[ $k ] = function_exists( 'mb_substr' ) ? mb_substr( $v, 0, 2000 ) : substr( $v, 0, 2000 );
	}
	$d['sn_email']    = sanitize_email( $d['sn_email'] );
	$d['sn_linkedin'] = esc_url_raw( $d['sn_linkedin'] );
	$d['sn_talk_link'] = esc_url_raw( $d['sn_talk_link'] );

	if ( '' === $d['sn_name'] ) { qpsn_fail( 'Please enter your name.' ); }
	if ( ! is_email( $d['sn_email'] ) ) { qpsn_fail( 'Please enter a valid email address.' ); }
	if ( '' === $d['sn_company'] ) { qpsn_fail( 'Please enter your company.' ); }
	if ( '' === $d['sn_country'] ) { qpsn_fail( 'Please choose your country.' ); }
	if ( ! preg_match( '#^https?://([a-z0-9-]+\.)?linkedin\.com/#i', $d['sn_linkedin'] ) ) { qpsn_fail( 'Please enter your LinkedIn profile address.' ); }
	if ( '' === $d['sn_areas'] ) { qpsn_fail( 'Please choose at least one area of expertise.' ); }
	if ( ! isset( $raw['sn_consent'] ) || 'yes' !== $raw['sn_consent'] ) { qpsn_fail( 'Please confirm both consent boxes.' ); }

	$existing = get_posts( array(
		'post_type'   => 'qp_speaker',
		'post_status' => 'any',
		'meta_key'    => 'sn_email',
		'meta_value'  => $d['sn_email'],
		'numberposts' => 1,
		'fields'      => 'ids',
	) );
	if ( $existing ) {
		$id = (int) $existing[0];
		wp_update_post( array( 'ID' => $id, 'post_title' => $d['sn_name'] ) );
	} else {
		$id = wp_insert_post( array(
			'post_type'   => 'qp_speaker',
			'post_status' => 'publish',
			'post_title'  => $d['sn_name'],
		) );
	}
	if ( ! $id || is_wp_error( $id ) ) {
		qpsn_fail( 'We could not save your registration.', 500 );
	}
	foreach ( $d as $k => $v ) {
		update_post_meta( $id, $k, $v );
	}
	update_post_meta( $id, 'sn_consent_at', current_time( 'mysql' ) );
	update_post_meta( $id, 'sn_consent_text', QPSN_CONSENT_VERSION );

	/* Team notification */
	$lines = array();
	foreach ( qpsn_fields() as $k => $label ) {
		if ( '' !== $d[ $k ] ) {
			$lines[] = $label . ': ' . $d[ $k ];
		}
	}
	$body = "A new speaker registered.\n\n" . implode( "\n", $lines ) . "\n\nManage: " . admin_url( 'post.php?post=' . $id . '&action=edit' ) . "\n";
	wp_mail(
		QPSN_NOTIFY,
		'New speaker registration: ' . $d['sn_name'],
		$body,
		array( 'Reply-To: ' . $d['sn_name'] . ' <' . $d['sn_email'] . '>' )
	);

	/* Confirmation to the speaker */
	$conf  = "Hi " . $d['sn_name'] . ",\n\n";
	$conf .= "Thank you for joining the QualiPulse Speaker Network. We have your details.\n\n";
	$conf .= "A reminder of how this works: joining is an expression of interest. We cannot promise a speaking slot, fee or travel support. If an organiser asks us for a speaker like you, we will email you first and share your profile only if you agree.\n\n";
	$conf .= "To change or delete your profile, reply to this email or write to " . QPSN_NOTIFY . ".\n\nQualiPulse\n";
	wp_mail( $d['sn_email'], 'You are in the QualiPulse Speaker Network', $conf, array( 'Reply-To: ' . QPSN_NOTIFY ) );

	wp_send_json_success( array( 'data' => array( 'redirect_url' => QPSN_THANKS ) ) );
}

/* ---------- Admin: columns, details box, CSV ---------- */

add_filter( 'manage_qp_speaker_posts_columns', function () {
	return array(
		'cb'         => '<input type="checkbox" />',
		'title'      => 'Name',
		'sn_email'   => 'Email',
		'sn_company' => 'Company',
		'sn_country' => 'Country',
		'sn_areas'   => 'Expertise',
		'sn_paid'    => 'Paid or unpaid',
		'date'       => 'Registered',
	);
} );

add_action( 'manage_qp_speaker_posts_custom_column', function ( $col, $post_id ) {
	if ( in_array( $col, array( 'sn_email', 'sn_company', 'sn_country', 'sn_areas', 'sn_paid' ), true ) ) {
		echo esc_html( (string) get_post_meta( $post_id, $col, true ) );
	}
}, 10, 2 );

add_action( 'add_meta_boxes', function () {
	add_meta_box( 'qpsn_details', 'Registration details', function ( $post ) {
		echo '<table class="widefat striped"><tbody>';
		foreach ( qpsn_fields() as $k => $label ) {
			$v = (string) get_post_meta( $post->ID, $k, true );
			if ( '' === $v ) { continue; }
			echo '<tr><th style="width:200px">' . esc_html( $label ) . '</th><td>' . nl2br( esc_html( $v ) ) . '</td></tr>';
		}
		echo '<tr><th>Consent given</th><td>' . esc_html( (string) get_post_meta( $post->ID, 'sn_consent_at', true ) ) . ' (' . esc_html( (string) get_post_meta( $post->ID, 'sn_consent_text', true ) ) . ')</td></tr>';
		echo '</tbody></table>';
		echo '<p class="description">To delete this person, move the entry to trash and then delete it permanently.</p>';
	}, 'qp_speaker', 'normal', 'high' );
} );

add_action( 'admin_notices', function () {
	$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
	if ( $screen && 'edit-qp_speaker' === $screen->id && current_user_can( 'manage_options' ) ) {
		$url = wp_nonce_url( admin_url( 'admin-post.php?action=qp_speaker_csv' ), 'qp_speaker_csv' );
		echo '<div class="notice notice-info"><p><a class="button button-primary" href="' . esc_url( $url ) . '">Download all as CSV</a></p></div>';
	}
} );

function qpsn_csv_cell( $v ) {
	$v = (string) $v;
	if ( '' !== $v && in_array( $v[0], array( '=', '+', '-', '@', "\t", "\r" ), true ) ) {
		$v = "'" . $v;
	}
	return $v;
}

add_action( 'admin_post_qp_speaker_csv', function () {
	if ( ! current_user_can( 'manage_options' ) ) { wp_die( 'Not allowed.' ); }
	check_admin_referer( 'qp_speaker_csv' );
	nocache_headers();
	header( 'Content-Type: text/csv; charset=utf-8' );
	header( 'Content-Disposition: attachment; filename=speaker-network-' . gmdate( 'Y-m-d' ) . '.csv' );
	$out = fopen( 'php://output', 'w' );
	fwrite( $out, "\xEF\xBB\xBF" );
	$head = array_merge( array( 'Registered' ), array_values( qpsn_fields() ), array( 'Consent given', 'Consent text' ) );
	fputcsv( $out, $head );
	$posts = get_posts( array( 'post_type' => 'qp_speaker', 'post_status' => 'any', 'numberposts' => -1, 'orderby' => 'date', 'order' => 'DESC' ) );
	foreach ( $posts as $p ) {
		$row = array( $p->post_date );
		foreach ( array_keys( qpsn_fields() ) as $k ) {
			$row[] = qpsn_csv_cell( get_post_meta( $p->ID, $k, true ) );
		}
		$row[] = get_post_meta( $p->ID, 'sn_consent_at', true );
		$row[] = get_post_meta( $p->ID, 'sn_consent_text', true );
		fputcsv( $out, $row );
	}
	fclose( $out );
	exit;
} );
