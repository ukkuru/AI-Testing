<?php
/**
 * Plugin Name: QualiPulse Sitemap Fix
 * Description: Keeps the noindex Speaker Network thank you page out of the Rank Math sitemap and clears the sitemap cache once.
 * Version: 1.0.0
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

const QPSF_EXCLUDE = array( 2072 );

add_filter( 'rank_math/sitemap/entry', function ( $url, $type, $object ) {
	if ( 'post' === $type && is_object( $object ) && in_array( (int) $object->ID, QPSF_EXCLUDE, true ) ) {
		return false;
	}
	return $url;
}, 10, 3 );

add_action( 'init', function () {
	if ( get_option( 'qpsf_done_v1' ) ) { return; }
	if ( class_exists( '\RankMath\Sitemap\Cache' ) ) {
		\RankMath\Sitemap\Cache::invalidate_storage();
	}
	do_action( 'rank_math/sitemap/clear_cache' );
	update_option( 'qpsf_done_v1', time(), false );
}, 99 );
