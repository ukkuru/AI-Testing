<?php
/**
 * Plugin Name: Testmetry Title Case Fix
 * Description: Rank Math capitalises every word in the title tag ("Template And Example"). For the pages listed in tmtc_ids() this shows the title exactly as saved in Rank Math instead, in the title tag, og:title, twitter:title and schema headline. Other pages are untouched. Deactivate to undo.
 * Version: 1.0.0
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

/* Posts rewritten on 29 Nov 2026. Add an ID here to show its saved title as typed. */
function tmtc_ids() { return array( 3515, 5199, 6292, 6324, 6706, 7908, 8222 ); }

function tmtc_title() {
	if ( ! is_singular() ) { return ''; }
	$id = get_queried_object_id();
	if ( ! $id || ! in_array( $id, tmtc_ids(), true ) ) { return ''; }
	$t = get_post_meta( $id, 'rank_math_title', true );
	if ( ! is_string( $t ) || '' === trim( $t ) || false !== strpos( $t, '%' ) ) { return ''; }
	return wp_strip_all_tags( $t );
}

foreach ( array(
	'rank_math/frontend/title',
	'rank_math/opengraph/facebook/og_title',
	'rank_math/opengraph/twitter/twitter_title',
	'pre_get_document_title',
) as $tmtc_hook ) {
	add_filter( $tmtc_hook, function ( $title ) {
		$t = tmtc_title();
		return '' === $t ? $title : $t;
	}, 99 );
}

add_filter( 'rank_math/json_ld', function ( $data ) {
	$t = tmtc_title();
	if ( '' === $t || ! is_array( $data ) ) { return $data; }
	array_walk_recursive( $data, function ( &$v, $k ) use ( $t ) {
		if ( 'headline' === $k && is_string( $v ) ) { $v = $t; }
	} );
	return $data;
}, 99 );
