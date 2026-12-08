<?php
/**
 * Plugin Name: QualiPulse Rank Math REST Bridge (temporary)
 * Description: Exposes Rank Math SEO title, description and focus keyword to the REST API for users who can edit the post, so the 2027 year update can read and save them. Saved values stay if the plugin is removed. Safe to delete after use.
 * Version: 1.0.0
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

add_action( 'init', function () {
	foreach ( array( 'post', 'page' ) as $type ) {
		foreach ( array( 'rank_math_title', 'rank_math_description', 'rank_math_focus_keyword' ) as $key ) {
			register_post_meta( $type, $key, array(
				'type'          => 'string',
				'single'        => true,
				'show_in_rest'  => true,
				'auth_callback' => function ( $allowed, $meta_key, $post_id ) {
					return current_user_can( 'edit_post', $post_id );
				},
			) );
		}
	}
} );
