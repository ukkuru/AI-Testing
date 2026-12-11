<?php
/**
 * Plugin Name: QualiPulse Sitemap Refresh
 * Description: Clears the Rank Math sitemap cache once so the new free tool pages appear in the sitemap.
 * Version: 1.0.0
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

add_action( 'init', function () {
	if ( get_option( 'qpsr_done_v1' ) ) { return; }
	if ( class_exists( '\RankMath\Sitemap\Cache' ) ) {
		\RankMath\Sitemap\Cache::invalidate_storage();
	}
	do_action( 'rank_math/sitemap/clear_cache' );
	update_option( 'qpsr_done_v1', time(), false );
}, 99 );
