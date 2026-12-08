<?php
/**
 * Plugin Name: Teastory Year Redirects
 * Description: 301 redirects for posts whose slug year was updated to 2027, each in one hop to the final URL. Also clears the Rank Math sitemap cache once. Deactivate to undo.
 * Version: 1.0.0
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function tsyr_map() {
	$new = 'https://teastory.blog/2025/06/23/ice-tea-trends-2027-what-every-tea-drinker-should-know/';
	return array(
		'/ice-tea-trends-2025-what-every-tea-drinker-should-know'                 => $new,
		'/2025/06/23/ice-tea-trends-2025-what-every-tea-drinker-should-know'      => $new,
	);
}

add_action( 'template_redirect', function () {
	if ( is_admin() ) { return; }
	$path = untrailingslashit( strtok( $_SERVER['REQUEST_URI'] ?? '', '?' ) );
	$map  = tsyr_map();
	if ( isset( $map[ $path ] ) ) {
		wp_redirect( $map[ $path ], 301 );
		exit;
	}
}, 0 );

add_action( 'init', function () {
	if ( get_option( 'tsyr_cache_cleared_v1' ) ) { return; }
	if ( class_exists( '\RankMath\Sitemap\Cache' ) ) {
		\RankMath\Sitemap\Cache::invalidate_storage();
	}
	do_action( 'rank_math/sitemap/clear_cache' );
	update_option( 'tsyr_cache_cleared_v1', time(), false );
}, 99 );
