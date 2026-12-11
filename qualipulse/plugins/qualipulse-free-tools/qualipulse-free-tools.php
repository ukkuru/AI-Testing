<?php
/**
 * Plugin Name: QualiPulse Free Tools
 * Description: Creates or refreshes the free SEO tool pages from bundled files. Missing pages are created as drafts. Existing pages get their content and Rank Math fields refreshed once per version. Deactivate and delete after use; the pages stay.
 * Version: 1.6.0
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

add_action( 'init', function () {
	$opt = 'qpft_sync_v16';
	if ( get_option( $opt ) ) { return; }
	$dir   = plugin_dir_path( __FILE__ );
	$pages = json_decode( (string) file_get_contents( $dir . 'pages.json' ), true );
	if ( ! is_array( $pages ) ) { return; }
	$done = array();
	kses_remove_filters();
	foreach ( $pages as $slug => $p ) {
		$content = file_get_contents( $dir . 'pages/' . $slug . '.html' );
		if ( false === $content ) { $done[ $slug ] = 'missing file'; continue; }
		$existing = get_page_by_path( $slug, OBJECT, 'page' );
		if ( $existing ) {
			$id = wp_update_post( wp_slash( array( 'ID' => $existing->ID, 'post_content' => $content ) ), true );
			$tag = 'updated';
		} else {
			$id = wp_insert_post( wp_slash( array( 'post_type' => 'page', 'post_status' => 'draft', 'post_title' => $p['title'], 'post_name' => $slug, 'post_content' => $content ) ), true );
			$tag = 'created';
		}
		if ( is_wp_error( $id ) ) { $done[ $slug ] = 'error:' . $id->get_error_message(); continue; }
		update_post_meta( $id, '_wp_page_template', 'elementor_canvas' );
		update_post_meta( $id, 'rank_math_title', $p['rm_title'] );
		update_post_meta( $id, 'rank_math_description', $p['rm_desc'] );
		update_post_meta( $id, 'rank_math_focus_keyword', $p['rm_kw'] );
		$done[ $slug ] = $tag . ':' . $id;
	}
	kses_init_filters();
	update_option( $opt, $done, false );
}, 100 );
