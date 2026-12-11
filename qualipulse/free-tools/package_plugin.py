#!/usr/bin/env python3
"""Optional extra args list the only slugs to include (others are left alone on the site).
Copy built blocks and metadata into plugins/qualipulse-free-tools and write the zip for upload.
Usage: python3 package_plugin.py <version like 1.3.0> <slug suffix like 13>"""
import json, re, sys, shutil, pathlib, html, subprocess
ROOT = pathlib.Path(__file__).parent
P = ROOT.parent / 'plugins' / 'qualipulse-free-tools'
ver, suf = sys.argv[1], sys.argv[2]
only = sys.argv[3:]
shutil.rmtree(P / 'pages', ignore_errors=True)
(P / 'pages').mkdir(exist_ok=True)
meta = {}
for d in sorted((ROOT / 'tools').iterdir()):
    spec = d / 'spec.json'; blocks = ROOT / 'out' / f'{d.name}.blocks.html'
    if not spec.exists() or not blocks.exists(): continue
    if only and d.name not in only: continue
    s = json.loads(spec.read_text())
    title = html.unescape(re.sub(r'<[^>]+>', '', s['h1_html'])).strip()
    meta[d.name] = {'title': title, 'rm_title': s['meta_title'], 'rm_desc': s['meta_description'], 'rm_kw': s['focus_keyword']}
    shutil.copy(blocks, P / 'pages' / f'{d.name}.html')
(P / 'pages.json').write_text(json.dumps(meta, indent=1, ensure_ascii=False))
php = f'''<?php
/**
 * Plugin Name: QualiPulse Free Tools
 * Description: Creates or refreshes the free SEO tool pages from bundled files. Missing pages are created as drafts. Existing pages get their content and Rank Math fields refreshed once per version. Deactivate and delete after use; the pages stay.
 * Version: {ver}
 */
if ( ! defined( 'ABSPATH' ) ) {{ exit; }}

add_action( 'init', function () {{
	$opt = 'qpft_sync_v{suf}';
	if ( get_option( $opt ) ) {{ return; }}
	$dir   = plugin_dir_path( __FILE__ );
	$pages = json_decode( (string) file_get_contents( $dir . 'pages.json' ), true );
	if ( ! is_array( $pages ) ) {{ return; }}
	$done = array();
	kses_remove_filters();
	foreach ( $pages as $slug => $p ) {{
		$content = file_get_contents( $dir . 'pages/' . $slug . '.html' );
		if ( false === $content ) {{ $done[ $slug ] = 'missing file'; continue; }}
		$existing = get_page_by_path( $slug, OBJECT, 'page' );
		if ( $existing ) {{
			$id = wp_update_post( wp_slash( array( 'ID' => $existing->ID, 'post_content' => $content ) ), true );
			$tag = 'updated';
		}} else {{
			$id = wp_insert_post( wp_slash( array( 'post_type' => 'page', 'post_status' => 'draft', 'post_title' => $p['title'], 'post_name' => $slug, 'post_content' => $content ) ), true );
			$tag = 'created';
		}}
		if ( is_wp_error( $id ) ) {{ $done[ $slug ] = 'error:' . $id->get_error_message(); continue; }}
		update_post_meta( $id, '_wp_page_template', 'elementor_canvas' );
		update_post_meta( $id, 'rank_math_title', $p['rm_title'] );
		update_post_meta( $id, 'rank_math_description', $p['rm_desc'] );
		update_post_meta( $id, 'rank_math_focus_keyword', $p['rm_kw'] );
		$done[ $slug ] = $tag . ':' . $id;
	}}
	kses_init_filters();
	update_option( $opt, $done, false );
}}, 100 );
'''
(P / 'qualipulse-free-tools.php').write_text(php)
out = pathlib.Path('/tmp/qpft'); shutil.rmtree(out, ignore_errors=True); out.mkdir()
dst = out / f'qualipulse-free-tools-{suf}'
shutil.copytree(P, dst)
(dst / 'qualipulse-free-tools.php').rename(dst / f'qualipulse-free-tools-{suf}.php')
subprocess.check_call(['zip', '-qr', f'qualipulse-free-tools-{suf}.zip', dst.name], cwd=out)
print(subprocess.check_output(['sha256sum', str(out / f'qualipulse-free-tools-{suf}.zip')]).decode())
print(sorted(meta))
