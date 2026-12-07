<?php
/**
 * Plugin Name: QualiPulse Speaker Network SEO
 * Description: SEO title, meta description, social image and noindex for the three Speaker Network pages.
 * Version: 1.0.0
 * Author: QualiPulse
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function qpsns_map() {
	$img = 'https://qualipulse.tech/wp-content/uploads/2026/12/Conference-audience-listening-to-a-speaker.jpg';
	return array(
		2070 => array(
			'title' => 'Become a Conference Speaker | QualiPulse Speaker Network',
			'desc'  => 'Join the QualiPulse Speaker Network. Tech conference organisers and meetup hosts find speakers in test automation, AI, DevOps and more. Free to join.',
			'image' => $img,
		),
		2071 => array(
			'title' => 'Speaker Registration | Join the QualiPulse Speaker Network',
			'desc'  => 'Register your interest as a conference speaker. Share your expertise and where you can speak. Takes 3 minutes. No guarantee of a speaking slot.',
			'image' => $img,
		),
		2072 => array(
			'title' => 'Thank You | QualiPulse Speaker Network',
			'desc'  => 'Your speaker registration is received. We will email you before we share your profile with any event organiser.',
			'image' => '',
		),
	);
}

function qpsns_pick( $key, $default ) {
	if ( is_admin() || ! is_singular( 'page' ) ) { return $default; }
	$map = qpsns_map();
	$id  = get_queried_object_id();
	if ( isset( $map[ $id ] ) && '' !== $map[ $id ][ $key ] ) {
		return $map[ $id ][ $key ];
	}
	return $default;
}

foreach ( array(
	'rank_math/frontend/title'                        => 'title',
	'rank_math/opengraph/facebook/og_title'           => 'title',
	'rank_math/opengraph/twitter/twitter_title'       => 'title',
	'pre_get_document_title'                          => 'title',
	'rank_math/frontend/description'                  => 'desc',
	'rank_math/opengraph/facebook/og_description'     => 'desc',
	'rank_math/opengraph/twitter/twitter_description' => 'desc',
	'rank_math/opengraph/facebook/image'              => 'image',
	'rank_math/opengraph/twitter/image'               => 'image',
) as $qpsns_hook => $qpsns_key ) {
	add_filter( $qpsns_hook, function ( $v ) use ( $qpsns_key ) {
		return qpsns_pick( $qpsns_key, $v );
	}, 99 );
}

add_filter( 'rank_math/frontend/robots', function ( $robots ) {
	if ( is_singular( 'page' ) && 2072 === get_queried_object_id() && is_array( $robots ) ) {
		$robots['index']  = 'noindex';
		$robots['follow'] = 'follow';
	}
	return $robots;
}, 99 );
