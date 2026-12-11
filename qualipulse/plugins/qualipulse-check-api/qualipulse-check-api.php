<?php
/**
 * Plugin Name: QualiPulse Check API
 * Description: Small, rate limited REST helpers for the free SEO checker tools (redirect chain, page or file fetch, link status). Public tools call these from qualipulse.tech only.
 * Version: 1.0.0
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

define( 'QPC_UA', 'QualiPulseFreeTools/1.0 (+https://qualipulse.tech/free-seo-tools/)' );
define( 'QPC_UA_MOBILE', 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36 QualiPulseFreeTools/1.0' );
define( 'QPC_IP_LIMIT', 60 );    // units per visitor per hour.
define( 'QPC_ALL_LIMIT', 3000 ); // units for the whole site per hour.

/* ---------- guards ---------- */

function qpc_ip() {
	$h = isset( $_SERVER['HTTP_X_FORWARDED_FOR'] ) ? (string) $_SERVER['HTTP_X_FORWARDED_FOR'] : '';
	if ( $h ) {
		$p = trim( explode( ',', $h )[0] );
		if ( filter_var( $p, FILTER_VALIDATE_IP ) ) { return $p; }
	}
	return isset( $_SERVER['REMOTE_ADDR'] ) ? (string) $_SERVER['REMOTE_ADDR'] : '0';
}

function qpc_origin_ok() {
	$o = '';
	if ( ! empty( $_SERVER['HTTP_ORIGIN'] ) ) { $o = (string) $_SERVER['HTTP_ORIGIN']; }
	elseif ( ! empty( $_SERVER['HTTP_REFERER'] ) ) { $o = (string) $_SERVER['HTTP_REFERER']; }
	$host = wp_parse_url( $o, PHP_URL_HOST );
	return in_array( $host, array( 'qualipulse.tech', 'www.qualipulse.tech' ), true );
}

function qpc_permission() {
	if ( ! qpc_origin_ok() ) {
		return new WP_Error( 'qpc_forbidden', 'This checker only works from the QualiPulse tool pages.', array( 'status' => 403 ) );
	}
	return true;
}

function qpc_rate( $units ) {
	$hour = gmdate( 'YmdH' );
	$k1   = 'qpc_ip_' . md5( qpc_ip() ) . '_' . $hour;
	$k2   = 'qpc_all_' . $hour;
	$n1   = (int) get_transient( $k1 );
	$n2   = (int) get_transient( $k2 );
	if ( $n1 + $units > QPC_IP_LIMIT ) {
		return new WP_Error( 'qpc_rate', 'You have used the hourly limit of free checks. Please try again in a while.', array( 'status' => 429 ) );
	}
	if ( $n2 + $units > QPC_ALL_LIMIT ) {
		return new WP_Error( 'qpc_busy', 'The free checkers are busy right now. Please try again later.', array( 'status' => 429 ) );
	}
	set_transient( $k1, $n1 + $units, HOUR_IN_SECONDS );
	set_transient( $k2, $n2 + $units, HOUR_IN_SECONDS );
	return true;
}

function qpc_public_ip( $ip ) {
	return (bool) filter_var( $ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE );
}

function qpc_resolve( $host ) {
	$ips = array();
	$a   = @dns_get_record( $host, DNS_A );
	if ( is_array( $a ) ) { foreach ( $a as $r ) { if ( ! empty( $r['ip'] ) ) { $ips[] = $r['ip']; } } }
	$q = @dns_get_record( $host, DNS_AAAA );
	if ( is_array( $q ) ) { foreach ( $q as $r ) { if ( ! empty( $r['ipv6'] ) ) { $ips[] = $r['ipv6']; } } }
	if ( ! $ips ) {
		$l = @gethostbynamel( $host );
		if ( is_array( $l ) ) { $ips = $l; }
	}
	return array_values( array_unique( $ips ) );
}

/** Returns a clean absolute URL or WP_Error. */
function qpc_clean_url( $raw ) {
	$u = trim( (string) $raw );
	if ( '' === $u ) { return new WP_Error( 'qpc_bad_url', 'Enter a web address.', array( 'status' => 400 ) ); }
	if ( strlen( $u ) > 2000 ) { return new WP_Error( 'qpc_bad_url', 'That address is too long.', array( 'status' => 400 ) ); }
	if ( preg_match( '/[\x00-\x20\x7f]/', $u ) ) { return new WP_Error( 'qpc_bad_url', 'Remove spaces and control characters from the address.', array( 'status' => 400 ) ); }
	if ( ! preg_match( '#^[a-z][a-z0-9+.\-]*://#i', $u ) ) { $u = 'https://' . $u; }
	$p = wp_parse_url( $u );
	if ( ! $p || empty( $p['host'] ) || empty( $p['scheme'] ) ) { return new WP_Error( 'qpc_bad_url', 'That does not look like a web address.', array( 'status' => 400 ) ); }
	$scheme = strtolower( $p['scheme'] );
	if ( 'http' !== $scheme && 'https' !== $scheme ) { return new WP_Error( 'qpc_bad_url', 'Only http and https addresses can be checked.', array( 'status' => 400 ) ); }
	if ( isset( $p['user'] ) || isset( $p['pass'] ) ) { return new WP_Error( 'qpc_bad_url', 'Addresses with a username or password are not allowed.', array( 'status' => 400 ) ); }
	if ( isset( $p['port'] ) && ! in_array( (int) $p['port'], array( 80, 443 ), true ) ) { return new WP_Error( 'qpc_bad_url', 'Only the standard web ports (80 and 443) can be checked.', array( 'status' => 400 ) ); }
	$host = strtolower( rtrim( trim( $p['host'], '[]' ), '.' ) );
	if ( filter_var( $host, FILTER_VALIDATE_IP ) ) {
		if ( ! qpc_public_ip( $host ) ) { return new WP_Error( 'qpc_private', 'That address points to a private or reserved network, so it cannot be checked.', array( 'status' => 400 ) ); }
	} else {
		if ( false === strpos( $host, '.' ) || ! preg_match( '/^[a-z0-9.\-]+$/', $host ) ) {
			return new WP_Error( 'qpc_bad_url', 'Use a full domain name such as example.com.', array( 'status' => 400 ) );
		}
		$ips = qpc_resolve( $host );
		if ( ! $ips ) { return new WP_Error( 'qpc_dns', 'We could not find that domain. Check the spelling.', array( 'status' => 400 ) ); }
		foreach ( $ips as $ip ) {
			if ( ! qpc_public_ip( $ip ) ) { return new WP_Error( 'qpc_private', 'That domain points to a private or reserved network, so it cannot be checked.', array( 'status' => 400 ) ); }
		}
	}
	$out = $scheme . '://' . ( false !== strpos( $host, ':' ) ? '[' . $host . ']' : $host );
	if ( isset( $p['port'] ) ) { $out .= ':' . (int) $p['port']; }
	$out .= isset( $p['path'] ) && '' !== $p['path'] ? $p['path'] : '/';
	if ( isset( $p['query'] ) ) { $out .= '?' . $p['query']; }
	return $out;
}

/** Resolve a Location header against the URL it came from. */
function qpc_abs( $base, $loc ) {
	$loc = trim( (string) $loc );
	if ( '' === $loc ) { return ''; }
	if ( preg_match( '#^https?://#i', $loc ) ) { return $loc; }
	$b = wp_parse_url( $base );
	if ( ! $b || empty( $b['scheme'] ) || empty( $b['host'] ) ) { return ''; }
	$origin = $b['scheme'] . '://' . $b['host'] . ( isset( $b['port'] ) ? ':' . $b['port'] : '' );
	if ( 0 === strpos( $loc, '//' ) ) { return $b['scheme'] . ':' . $loc; }
	if ( '/' === $loc[0] ) { return $origin . $loc; }
	if ( '?' === $loc[0] ) { return $origin . ( isset( $b['path'] ) ? $b['path'] : '/' ) . $loc; }
	$dir = isset( $b['path'] ) ? preg_replace( '#/[^/]*$#', '/', $b['path'] ) : '/';
	$path = $dir . $loc;
	$segs = array();
	foreach ( explode( '/', preg_replace( '/[?#].*$/', '', $path ) ) as $s ) {
		if ( '..' === $s ) { array_pop( $segs ); }
		elseif ( '.' !== $s ) { $segs[] = $s; }
	}
	$tail = '';
	if ( preg_match( '/[?#].*$/', $path, $m ) ) { $tail = $m[0]; }
	return $origin . '/' . ltrim( implode( '/', $segs ), '/' ) . $tail;
}

function qpc_http( $url, $method = 'GET', $limit = 262144, $ua = QPC_UA ) {
	$t = microtime( true );
	$r = wp_remote_request( $url, array(
		'method'              => $method,
		'timeout'             => 7,
		'redirection'         => 0,
		'user-agent'          => $ua,
		'limit_response_size' => $limit,
		'reject_unsafe_urls'  => true,
		'headers'             => array( 'Accept' => '*/*', 'Accept-Encoding' => 'gzip' ),
	) );
	$ms = (int) round( ( microtime( true ) - $t ) * 1000 );
	return array( $r, $ms );
}

function qpc_err_text( $e ) {
	$m = $e->get_error_message();
	if ( false !== stripos( $m, 'timed out' ) || false !== stripos( $m, 'timeout' ) ) { return 'The site took too long to answer.'; }
	if ( false !== stripos( $m, 'resolve host' ) ) { return 'The domain could not be found.'; }
	if ( false !== stripos( $m, 'SSL' ) || false !== stripos( $m, 'certificate' ) ) { return 'The secure connection failed (certificate problem).'; }
	if ( false !== stripos( $m, 'connect' ) ) { return 'Could not connect to the site.'; }
	return 'The request failed.';
}

function qpc_utf8( $s ) {
	if ( function_exists( 'mb_convert_encoding' ) ) { return mb_convert_encoding( (string) $s, 'UTF-8', 'UTF-8' ); }
	return (string) $s;
}

function qpc_hdr( $r, $name ) {
	$v = wp_remote_retrieve_header( $r, $name );
	if ( is_array( $v ) ) { $v = implode( ', ', $v ); }
	return (string) $v;
}

/* ---------- endpoints ---------- */

function qpc_chain( WP_REST_Request $req ) {
	$j    = $req->get_json_params();
	$j    = is_array( $j ) ? $j : array();
	$rate = qpc_rate( 1 );
	if ( is_wp_error( $rate ) ) { return $rate; }
	$url = qpc_clean_url( isset( $j['url'] ) ? $j['url'] : '' );
	if ( is_wp_error( $url ) ) { return $url; }
	$ua       = ( isset( $j['ua'] ) && 'mobile' === $j['ua'] ) ? QPC_UA_MOBILE : QPC_UA;
	$hops     = array();
	$seen     = array( $url => true );
	$loop     = false;
	$trunc    = false;
	$deadline = microtime( true ) + 22;
	$total    = 0;
	for ( $i = 0; $i < 10; $i++ ) {
		if ( microtime( true ) > $deadline ) { $trunc = true; break; }
		list( $r, $ms ) = qpc_http( $url, 'GET', 65536, $ua );
		$total += $ms;
		if ( is_wp_error( $r ) ) {
			$hops[] = array( 'url' => $url, 'status' => 0, 'error' => qpc_err_text( $r ), 'ms' => $ms );
			break;
		}
		$code = (int) wp_remote_retrieve_response_code( $r );
		$loc  = qpc_hdr( $r, 'location' );
		$hop  = array( 'url' => $url, 'status' => $code, 'ms' => $ms, 'server' => qpc_hdr( $r, 'server' ), 'content_type' => qpc_hdr( $r, 'content-type' ) );
		if ( $code >= 300 && $code < 400 && '' !== $loc ) {
			$next = qpc_abs( $url, $loc );
			$hop['location'] = $next ? $next : $loc;
			$hops[] = $hop;
			$clean  = $next ? qpc_clean_url( $next ) : new WP_Error( 'x', 'bad' );
			if ( is_wp_error( $clean ) ) {
				$hops[ count( $hops ) - 1 ]['blocked'] = 'The next address is not a public web address that this tool can follow.';
				break;
			}
			if ( isset( $seen[ $clean ] ) ) { $loop = true; break; }
			$seen[ $clean ] = true;
			$url            = $clean;
			if ( 9 === $i ) { $trunc = true; }
			continue;
		}
		if ( 200 === $code && preg_match( '/<meta[^>]+http-equiv=["\']?refresh["\']?[^>]*content=["\']?\s*\d+\s*;\s*url=([^"\'>\s]+)/i', (string) wp_remote_retrieve_body( $r ), $m ) ) {
			$hop['meta_refresh'] = qpc_abs( $url, html_entity_decode( $m[1] ) );
		}
		$hops[] = $hop;
		break;
	}
	return array( 'requested' => array_key_first( $seen ), 'hops' => $hops, 'loop' => $loop, 'truncated' => $trunc, 'total_ms' => $total );
}

function qpc_fetch( WP_REST_Request $req ) {
	$j    = $req->get_json_params();
	$j    = is_array( $j ) ? $j : array();
	$rate = qpc_rate( 1 );
	if ( is_wp_error( $rate ) ) { return $rate; }
	$url = qpc_clean_url( isset( $j['url'] ) ? $j['url'] : '' );
	if ( is_wp_error( $url ) ) { return $url; }
	$max = isset( $j['max_kb'] ) ? (int) $j['max_kb'] : 256;
	$max = max( 16, min( 1024, $max ) ) * 1024;
	$redirects = array();
	$cur       = $url;
	$res       = null;
	$deadline  = microtime( true ) + 20;
	for ( $i = 0; $i <= 5; $i++ ) {
		if ( microtime( true ) > $deadline ) { break; }
		list( $r, $ms ) = qpc_http( $cur, 'GET', $max );
		if ( is_wp_error( $r ) ) {
			return array( 'requested_url' => $url, 'final_url' => $cur, 'status' => 0, 'error' => qpc_err_text( $r ), 'redirects' => $redirects, 'body' => '', 'truncated' => false );
		}
		$code = (int) wp_remote_retrieve_response_code( $r );
		$loc  = qpc_hdr( $r, 'location' );
		if ( $code >= 300 && $code < 400 && '' !== $loc && $i < 5 ) {
			$next  = qpc_abs( $cur, $loc );
			$clean = $next ? qpc_clean_url( $next ) : new WP_Error( 'x', 'bad' );
			$redirects[] = array( 'url' => $cur, 'status' => $code, 'location' => $next );
			if ( is_wp_error( $clean ) ) {
				return array( 'requested_url' => $url, 'final_url' => $cur, 'status' => $code, 'error' => 'The redirect leads somewhere this tool cannot follow.', 'redirects' => $redirects, 'body' => '', 'truncated' => false );
			}
			$cur = $clean;
			continue;
		}
		$res = $r;
		break;
	}
	if ( null === $res ) {
		return array( 'requested_url' => $url, 'final_url' => $cur, 'status' => 0, 'error' => 'Too many redirects or the site was too slow.', 'redirects' => $redirects, 'body' => '', 'truncated' => false );
	}
	$body = (string) wp_remote_retrieve_body( $res );
	if ( strlen( $body ) > 2 && "\x1f\x8b" === substr( $body, 0, 2 ) ) {
		$d = @gzdecode( $body );
		if ( false !== $d ) { $body = substr( $d, 0, $max ); }
	}
	$ctype = strtolower( qpc_hdr( $res, 'content-type' ) );
	$texty = ( '' === $ctype ) || (bool) preg_match( '#(text/|xml|json|html|javascript)#', $ctype );
	$truncated = strlen( $body ) >= $max;
	return array(
		'requested_url' => $url,
		'final_url'     => $cur,
		'status'        => (int) wp_remote_retrieve_response_code( $res ),
		'redirects'     => $redirects,
		'headers'       => array(
			'content-type'   => qpc_hdr( $res, 'content-type' ),
			'content-length' => qpc_hdr( $res, 'content-length' ),
			'last-modified'  => qpc_hdr( $res, 'last-modified' ),
			'x-robots-tag'   => qpc_hdr( $res, 'x-robots-tag' ),
			'content-encoding' => qpc_hdr( $res, 'content-encoding' ),
		),
		'body'          => $texty ? qpc_utf8( $body ) : '',
		'binary'        => ! $texty,
		'truncated'     => $truncated,
	);
}

function qpc_status( WP_REST_Request $req ) {
	$j    = $req->get_json_params();
	$j    = is_array( $j ) ? $j : array();
	$list = isset( $j['urls'] ) && is_array( $j['urls'] ) ? array_values( $j['urls'] ) : array();
	$list = array_slice( $list, 0, 20 );
	if ( ! $list ) { return new WP_Error( 'qpc_bad_url', 'No addresses to check.', array( 'status' => 400 ) ); }
	$rate = qpc_rate( 1 );
	if ( is_wp_error( $rate ) ) { return $rate; }
	$results = array();
	$todo    = array();
	foreach ( $list as $i => $raw ) {
		$c = qpc_clean_url( $raw );
		if ( is_wp_error( $c ) ) {
			$results[ $i ] = array( 'url' => (string) $raw, 'status' => 0, 'error' => $c->get_error_message() );
		} else {
			$results[ $i ] = array( 'url' => $c, 'status' => 0 );
			$todo[ $i ]    = $c;
		}
	}
	$class = class_exists( '\WpOrg\Requests\Requests' ) ? '\WpOrg\Requests\Requests' : '\Requests';
	$run   = function ( $urls, $type ) use ( $class ) {
		$reqs = array();
		foreach ( $urls as $i => $u ) {
			$reqs[ $i ] = array(
				'url'     => $u,
				'type'    => $type,
				'headers' => array( 'User-Agent' => QPC_UA, 'Accept' => '*/*' ),
				'data'    => array(),
				'options' => array( 'timeout' => 7, 'connect_timeout' => 5, 'follow_redirects' => false, 'verify' => true ),
			);
		}
		return $class::request_multiple( $reqs, array( 'timeout' => 7, 'follow_redirects' => false ) );
	};
	$apply = function ( $out ) use ( &$results ) {
		$retry = array();
		foreach ( $out as $i => $resp ) {
			if ( is_object( $resp ) && isset( $resp->status_code ) ) {
				$results[ $i ]['status'] = (int) $resp->status_code;
				$h = $resp->headers;
				$loc = isset( $h['location'] ) ? (string) $h['location'] : '';
				if ( '' !== $loc ) { $results[ $i ]['location'] = qpc_abs( $results[ $i ]['url'], $loc ); }
				unset( $results[ $i ]['error'] );
			} else {
				$m = is_object( $resp ) && method_exists( $resp, 'getMessage' ) ? $resp->getMessage() : '';
				$results[ $i ]['status'] = 0;
				$results[ $i ]['error']  = ( false !== stripos( $m, 'timed out' ) || false !== stripos( $m, 'timeout' ) ) ? 'The site took too long to answer.' : ( ( false !== stripos( $m, 'resolve' ) ) ? 'The domain could not be found.' : ( ( false !== stripos( $m, 'SSL' ) || false !== stripos( $m, 'certificate' ) ) ? 'Certificate problem.' : 'Could not connect.' ) );
			}
		}
	};
	$deadline = microtime( true ) + 24;
	if ( $todo ) {
		$t   = microtime( true );
		$out = $run( $todo, 'HEAD' );
		$apply( $out );
		$retry = array();
		foreach ( $todo as $i => $u ) {
			$s = $results[ $i ]['status'];
			if ( 0 === $s || in_array( $s, array( 400, 403, 404, 405, 501 ), true ) ) { $retry[ $i ] = $u; }
		}
		if ( $retry && microtime( true ) < $deadline - 8 ) {
			$out2 = $run( $retry, 'GET' );
			$apply( $out2 );
		}
		$ms = (int) round( ( microtime( true ) - $t ) * 1000 );
	}
	return array( 'results' => array_values( $results ), 'ms' => isset( $ms ) ? $ms : 0 );
}

add_action( 'rest_api_init', function () {
	foreach ( array( 'chain' => 'qpc_chain', 'fetch' => 'qpc_fetch', 'status' => 'qpc_status' ) as $route => $cb ) {
		register_rest_route( 'qpc/v1', '/' . $route, array(
			'methods'             => 'POST',
			'callback'            => $cb,
			'permission_callback' => 'qpc_permission',
		) );
	}
} );
