<?php
/**
 * Plugin Name: QualiPulse Year Redirects
 * Description: 301 redirects, one hop to the final URL, for pages whose slug year changed from 2026 to 2027. Also clears the Rank Math sitemap cache once. Deactivate to undo.
 * Version: 1.0.0
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function qpyr_map() {
	$base = 'https://qualipulse.tech/';
	return array(
		'/seo-optimization-service-2026'  => $base . 'seo-optimization-service-2027/',
		'/seo-services-guide-2026'        => $base . 'seo-services-guide-2027/',
		'/seo-in-content-writing-the-2026' => $base . 'seo-in-content-writing-the-2027/',
	);
}

add_action( 'template_redirect', function () {
	if ( is_admin() ) { return; }
	$path = untrailingslashit( strtok( $_SERVER['REQUEST_URI'] ?? '', '?' ) );
	$map  = qpyr_map();
	if ( isset( $map[ $path ] ) ) {
		wp_redirect( $map[ $path ], 301 );
		exit;
	}
}, 0 );

add_action( 'init', function () {
	if ( get_option( 'qpyr_cache_cleared_v1' ) ) { return; }
	if ( class_exists( '\RankMath\Sitemap\Cache' ) ) {
		\RankMath\Sitemap\Cache::invalidate_storage();
	}
	do_action( 'rank_math/sitemap/clear_cache' );
	update_option( 'qpyr_cache_cleared_v1', time(), false );
}, 99 );
