<?php
/** Draws the buyer's details onto a copy of the picture. */
defined( 'ABSPATH' ) || exit;

function dc_open( $path ) {
	$info = is_readable( $path ) ? @getimagesize( $path ) : false;
	if ( ! $info ) {
		return new WP_Error( 'dc_missing', __( 'This file is missing. Please contact us.', 'diagram-credits' ) );
	}
	wp_raise_memory_limit( 'image' );
	$limit = wp_convert_hr_to_bytes( ini_get( 'memory_limit' ) );
	if ( $limit > 0 && $info[0] * $info[1] * 5 * 2.2 > $limit - memory_get_usage() ) {
		return new WP_Error( 'dc_large', __( 'This picture is too large to prepare. Please contact us.', 'diagram-credits' ) );
	}
	$make = array( IMAGETYPE_PNG => 'imagecreatefrompng', IMAGETYPE_JPEG => 'imagecreatefromjpeg', IMAGETYPE_WEBP => 'imagecreatefromwebp' );
	$raw  = isset( $make[ $info[2] ] ) ? @$make[ $info[2] ]( $path ) : false;
	if ( ! $raw ) {
		return new WP_Error( 'dc_open', __( 'This file could not be opened. Please contact us.', 'diagram-credits' ) );
	}
	// Flatten onto white, so see-through pictures stay readable.
	$img = imagecreatetruecolor( $info[0], $info[1] );
	imagefill( $img, 0, 0, imagecolorallocate( $img, 255, 255, 255 ) );
	imagecopy( $img, $raw, 0, 0, 0, 0, $info[0], $info[1] );
	imagedestroy( $raw );
	return $img;
}

function dc_font( $w = 400 ) {
	return DC_PATH . "assets/poppins-$w.ttf";
}

/** Faint slanted text across the whole picture, so cropping the strip is not enough. $alpha: 0 solid, 127 invisible. */
function dc_tile( $img, $text, $size = 0.0135, $alpha = 108 ) {
	$w  = imagesx( $img );
	$h  = imagesy( $img );
	$pt = max( 8, $w * $size );
	$b  = imagettfbbox( $pt, 0, dc_font( 600 ), $text );
	$tw = $b[2] - $b[0];
	$dx = $tw * 1.28;
	$dy = max( $pt * 7.2, $h / 7 );
	$c  = imagecolorallocatealpha( $img, 34, 48, 63, $alpha );
	imagealphablending( $img, true );
	for ( $y = -$dy; $y < $h + $tw; $y += $dy ) {
		for ( $x = -$tw; $x < $w; $x += $dx ) {
			imagettftext( $img, $pt, 24, (int) $x, (int) $y, $c, dc_font( 600 ), $text );
		}
	}
}

/** Names the built-in font cannot draw are left out; the email and code still identify the account. */
function dc_drawable( $s ) {
	$s = trim( preg_replace( '/\s+/u', ' ', wp_strip_all_tags( $s ) ) );
	return preg_match( '/^[\x{20}-\x{7E}\x{A1}-\x{FF}\x{131}\x{152}\x{153}]+$/u', $s ) ? mb_substr( $s, 0, 48 ) : '';
}

function dc_stamp( $path, array $who ) {
	$src = dc_open( $path );
	if ( is_wp_error( $src ) ) {
		return $src;
	}
	$w     = imagesx( $src );
	$h     = imagesy( $src );
	$strip = (int) max( 44, round( $w * 0.05 ) );
	dc_tile( $src, $who['code'] . '   ' . $who['email'] );
	$out = imagecreatetruecolor( $w, $h + $strip );
	imagecopy( $out, $src, 0, 0, 0, 0, $w, $h );
	imagedestroy( $src );
	$navy  = imagecolorallocate( $out, 28, 41, 55 );
	$amber = imagecolorallocate( $out, 242, 189, 58 );
	$white = imagecolorallocate( $out, 236, 240, 243 );
	imagefilledrectangle( $out, 0, $h, $w, $h + $strip, $navy );
	imagefilledrectangle( $out, 0, $h, $w, $h + max( 2, (int) ( $w * 0.0022 ) ), $amber );

	$name  = dc_drawable( $who['name'] );
	$left  = ( $name ? $name . '  ' : '' ) . $who['email'];
	$right = $who['code'] . '   ' . $who['time'];
	$pad   = $w * 0.018;
	$pt    = $w * 0.0128;
	do { // Long names and emails: shrink until both sides fit.
		$lb = imagettfbbox( $pt, 0, dc_font( 400 ), $left );
		$rb = imagettfbbox( $pt, 0, dc_font( 600 ), $right );
		$ok = ( $lb[2] - $lb[0] ) + ( $rb[2] - $rb[0] ) + $pad * 3.5 <= $w;
		if ( ! $ok ) {
			$pt *= 0.94;
		}
	} while ( ! $ok && $pt > 6 );
	$base = (int) ( $h + $strip / 2 + $pt * 0.62 );
	imagettftext( $out, $pt, 0, (int) $pad, $base, $white, dc_font( 400 ), $left );
	imagettftext( $out, $pt, 0, (int) ( $w - $pad - ( $rb[2] - $rb[0] ) ), $base, $amber, dc_font( 600 ), $right );

	ob_start();
	$jpg = 'jpg' === strtolower( pathinfo( $path, PATHINFO_EXTENSION ) );
	$jpg ? imagejpeg( $out, null, 92 ) : imagepng( $out, null, 7 );
	$data = ob_get_clean();
	imagedestroy( $out );
	return $data ? array( 'data' => $data, 'type' => $jpg ? 'image/jpeg' : 'image/png', 'ext' => $jpg ? 'jpg' : 'png' ) : new WP_Error( 'dc_draw', __( 'The download could not be prepared. Please try again.', 'diagram-credits' ) );
}
