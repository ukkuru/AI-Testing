<?php
/**
 * Plugin Name: QualiPulse Free Tools
 * Description: Creates the free SEO tool pages (drafts) from bundled files, sets Rank Math title, description and focus keyword. Runs once per version. Deactivate and delete after use; the pages stay.
 * Version: 1.1.0
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function qpft_pages() {
	return array(
		'free-seo-tools' => array( 'title' => 'Free SEO Tools for Software Companies', 'rm_title' => 'Free SEO Tools for Software Companies | QualiPulse', 'rm_desc' => 'Free SEO tools from QualiPulse: meta length checker, FAQ schema generator, SEO cost calculator, readability checker and UTM builder. No sign up needed.', 'rm_kw' => 'free seo tools' ),
		'meta-description-length-checker' => array( 'title' => 'Meta Description Length Checker with SERP Preview', 'rm_title' => 'Meta Description Length Checker and SERP Preview Tool', 'rm_desc' => 'Free meta description length checker. Count characters and estimated pixels for titles and descriptions, then see desktop and mobile SERP previews.', 'rm_kw' => 'meta description length checker' ),
		'faq-schema-generator' => array( 'title' => 'FAQ Schema Generator for JSON-LD Markup', 'rm_title' => 'FAQ Schema Generator: Free JSON-LD and Article Markup', 'rm_desc' => 'Free FAQ schema generator. Build valid FAQPage or Article JSON-LD in your browser, then copy it or download a .json file. No sign up needed.', 'rm_kw' => 'faq schema generator' ),
		'seo-cost-calculator' => array( 'title' => 'SEO Cost Calculator and Return Estimator', 'rm_title' => 'Free SEO Cost Calculator: Spend, ROI and Payback Month', 'rm_desc' => 'Free SEO cost calculator. Enter your content, link work and tool costs, add your traffic and conversion rates, and compare two scenarios for ROI and payback.', 'rm_kw' => 'seo cost calculator' ),
		'readability-checker' => array( 'title' => 'Readability Checker and Keyword Density Tool', 'rm_title' => 'Readability Checker and Keyword Density Tool | QualiPulse', 'rm_desc' => 'Free readability checker with Flesch scores, reading time, long sentence flags, passive voice estimate and a keyword density checker. Runs in your browser.', 'rm_kw' => 'readability checker' ),
		'utm-builder' => array( 'title' => 'UTM Builder for Google Analytics 4 Campaign Links', 'rm_title' => 'Free UTM Builder for GA4 Campaign Links and Bulk Tagging', 'rm_desc' => 'Free UTM builder for Google Analytics 4. Create campaign links with clean casing and encoding, use presets, or tag up to 50 URLs at once. No sign up.', 'rm_kw' => 'utm builder' ),
	);
}

add_action( 'init', function () {
	if ( get_option( 'qpft_created_v1' ) ) { return; }
	$dir  = plugin_dir_path( __FILE__ ) . 'pages/';
	$made = array();
	kses_remove_filters();
	foreach ( qpft_pages() as $slug => $p ) {
		$existing = get_page_by_path( $slug, OBJECT, 'page' );
		if ( $existing ) { $made[ $slug ] = 'exists:' . $existing->ID; continue; }
		$content = file_get_contents( $dir . $slug . '.html' );
		if ( false === $content ) { $made[ $slug ] = 'missing file'; continue; }
		$id = wp_insert_post( wp_slash( array(
			'post_type'    => 'page',
			'post_status'  => 'draft',
			'post_title'   => $p['title'],
			'post_name'    => $slug,
			'post_content' => $content,
		) ), true );
		if ( is_wp_error( $id ) ) { $made[ $slug ] = 'error:' . $id->get_error_message(); continue; }
		update_post_meta( $id, '_wp_page_template', 'elementor_canvas' );
		update_post_meta( $id, 'rank_math_title', $p['rm_title'] );
		update_post_meta( $id, 'rank_math_description', $p['rm_desc'] );
		update_post_meta( $id, 'rank_math_focus_keyword', $p['rm_kw'] );
		$made[ $slug ] = $id;
	}
	kses_init_filters();
	update_option( 'qpft_created_v1', $made, false );
}, 99 );

add_action( 'init', function () {
	if ( get_option( 'qpft_updated_v11' ) ) { return; }
	$dir  = plugin_dir_path( __FILE__ ) . 'pages/';
	$done = array();
	kses_remove_filters();
	foreach ( qpft_pages() as $slug => $p ) {
		$existing = get_page_by_path( $slug, OBJECT, 'page' );
		if ( ! $existing || 'draft' !== $existing->post_status ) { $done[ $slug ] = 'skipped'; continue; }
		$content = file_get_contents( $dir . $slug . '.html' );
		if ( false === $content ) { $done[ $slug ] = 'missing file'; continue; }
		$r = wp_update_post( wp_slash( array( 'ID' => $existing->ID, 'post_content' => $content ) ), true );
		$done[ $slug ] = is_wp_error( $r ) ? 'error:' . $r->get_error_message() : $existing->ID;
	}
	kses_init_filters();
	update_option( 'qpft_updated_v11', $done, false );
}, 100 );
