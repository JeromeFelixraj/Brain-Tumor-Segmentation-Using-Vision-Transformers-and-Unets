<?php
/** The download: check who it is, take the credit if needed, stamp the picture, send it. */
defined( 'ABSPATH' ) || exit;

function dc_owns( $user_id, $product_id, $key ) {
	global $wpdb;
	return (bool) $wpdb->get_var( $wpdb->prepare( "SELECT id FROM {$wpdb->prefix}dc_ledger WHERE reason = 'download' AND ref = %s", "$user_id-$product_id-$key" ) );
}

/** Returns the stamped picture, or a WP_Error that can be shown to the customer. */
function dc_prepare( $user_id, $product_id, $key ) {
	$files = dc_files( $product_id );
	if ( empty( $files[ $key ]['file'] ) || 'publish' !== get_post_status( $product_id ) ) {
		return new WP_Error( 'dc_none', __( 'This file is not available.', 'diagram-credits' ) );
	}
	if ( get_user_meta( $user_id, '_dc_blocked', true ) ) {
		return new WP_Error( 'dc_blocked', __( 'Downloads are paused on this account. Please contact us.', 'diagram-credits' ) );
	}
	return dc_with_lock( $user_id, function () use ( $user_id, $product_id, $key, $files ) {
		global $wpdb;
		$t      = $wpdb->prefix . 'dc_downloads';
		$recent = (int) $wpdb->get_var( $wpdb->prepare( "SELECT COUNT(*) FROM $t WHERE user_id = %d AND created_at > %s", $user_id, gmdate( 'Y-m-d H:i:s', time() - HOUR_IN_SECONDS ) ) );
		if ( $recent >= (int) apply_filters( 'dc_hourly_limit', 40 ) ) {
			return new WP_Error( 'dc_limit', __( 'That is a lot of downloads in one hour. Please try again later.', 'diagram-credits' ) );
		}
		$file = $files[ $key ];
		$cost = max( 0, (int) $file['cost'] );
		$pay  = $cost > 0 && ! dc_owns( $user_id, $product_id, $key );
		if ( $pay && dc_balance( $user_id ) < $cost ) {
			/* translators: %d: credits */
			return new WP_Error( 'dc_short', sprintf( _n( 'You need %d credit for this file.', 'You need %d credits for this file.', $cost, 'diagram-credits' ), $cost ) );
		}
		// Draw first, charge after: if the drawing fails, nobody loses a credit.
		$u   = get_userdata( $user_id );
		$pic = dc_stamp( dc_vault_dir() . '/' . basename( $file['file'] ), array(
			'name'  => trim( $u->first_name . ' ' . $u->last_name ) ?: $u->display_name,
			'email' => $u->user_email,
			'code'  => dc_licence( $user_id ),
			'time'  => wp_date( 'j M Y, H:i T' ),
		) );
		if ( is_wp_error( $pic ) ) {
			return $pic;
		}
		if ( $pay && ! dc_move( $user_id, -$cost, 'download', "$user_id-$product_id-$key", get_the_title( $product_id ) . ': ' . $file['label'] ) ) {
			return new WP_Error( 'dc_pay', __( 'The credit could not be used. Please try again.', 'diagram-credits' ) );
		}
		$wpdb->insert( $t, array( 'user_id' => $user_id, 'product_id' => $product_id, 'file_key' => $key, 'cost' => $pay ? $cost : 0, 'created_at' => gmdate( 'Y-m-d H:i:s' ) ) );
		$pic['paid'] = $pay ? $cost : 0;
		$pic['name'] = sanitize_title( get_the_title( $product_id ) ) . '-' . $key . '.' . $pic['ext'];
		return $pic;
	} );
}

function dc_handle_download() {
	$id   = absint( $_POST['product'] ?? 0 );
	$key  = sanitize_key( $_POST['file'] ?? '' );
	$ajax = ! empty( $_POST['ajax'] );
	$fail = function ( $msg, $code, $status ) use ( $ajax, $id ) {
		if ( $ajax ) {
			wp_send_json( array( 'error' => $msg, 'code' => $code ), $status );
		}
		if ( function_exists( 'wc_add_notice' ) ) {
			wc_add_notice( $msg, 'error' );
		}
		wp_safe_redirect( get_permalink( $id ) ?: home_url( '/' ) );
		exit;
	};
	if ( ! is_user_logged_in() ) {
		$fail( __( 'Please sign in first.', 'diagram-credits' ), 'signin', 401 );
	}
	if ( ! wp_verify_nonce( sanitize_key( $_POST['_wpnonce'] ?? '' ), 'dc_download' ) ) {
		$fail( __( 'This page is out of date. Please reload it and try again.', 'diagram-credits' ), 'stale', 403 );
	}
	$pic = dc_prepare( get_current_user_id(), $id, $key );
	if ( is_wp_error( $pic ) ) {
		$fail( $pic->get_error_message(), $pic->get_error_code(), 'dc_short' === $pic->get_error_code() ? 402 : 400 );
	}
	while ( ob_get_level() ) {
		ob_end_clean();
	}
	nocache_headers();
	header( 'Content-Type: ' . $pic['type'] );
	header( 'Content-Length: ' . strlen( $pic['data'] ) );
	header( 'Content-Disposition: attachment; filename="' . $pic['name'] . '"' );
	header( 'X-Content-Type-Options: nosniff' );
	header( 'X-DC-Balance: ' . dc_balance( get_current_user_id() ) );
	header( 'X-DC-Paid: ' . $pic['paid'] );
	echo $pic['data']; // phpcs:ignore WordPress.Security.EscapeOutput
	exit;
}
add_action( 'admin_post_dc_download', 'dc_handle_download' );
add_action( 'admin_post_nopriv_dc_download', 'dc_handle_download' );

/** The download buttons of one diagram. */
function dc_buttons( $product_id ) {
	$uid  = get_current_user_id();
	$have = dc_balance( $uid );
	$back = get_permalink( $product_id );
	$html = '<div class="dc-files">';
	foreach ( dc_files( $product_id ) as $key => $f ) {
		if ( empty( $f['file'] ) ) {
			continue;
		}
		$cost = (int) $f['cost'];
		$own  = $uid && $cost && dc_owns( $uid, $product_id, $key );
		$tag  = ! $cost ? __( 'Free', 'diagram-credits' ) : ( $own ? __( 'Yours', 'diagram-credits' ) : sprintf( _n( '%d credit', '%d credits', $cost, 'diagram-credits' ), $cost ) );
		$html .= '<div class="dc-file" data-cost="' . ( $own ? 0 : $cost ) . '"><div><strong>' . esc_html( $f['label'] ) . '</strong>' . ( ! empty( $f['about'] ) ? '<span>' . esc_html( $f['about'] ) . '</span>' : '' ) . '</div><em>' . esc_html( $tag ) . '</em>';
		if ( ! $uid ) {
			$html .= '<a class="dc-btn" href="' . esc_url( add_query_arg( 'dc_back', rawurlencode( $back ), wc_get_page_permalink( 'myaccount' ) ) ) . '">' . esc_html__( 'Sign in to download', 'diagram-credits' ) . '</a>';
		} else {
			$html .= '<form class="dc-form" method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">' . wp_nonce_field( 'dc_download', '_wpnonce', true, false )
				. '<input type="hidden" name="action" value="dc_download"><input type="hidden" name="product" value="' . (int) $product_id . '"><input type="hidden" name="file" value="' . esc_attr( $key ) . '">'
				. '<button class="dc-btn">' . esc_html( ! $cost || $own ? __( 'Download', 'diagram-credits' ) : sprintf( _n( 'Use %d credit', 'Use %d credits', $cost, 'diagram-credits' ), $cost ) ) . '</button></form>';
		}
		$html .= '</div>';
	}
	return $html . '<p class="dc-msg" role="status" hidden></p></div>';
}
add_shortcode( 'diagram_downloads', function ( $a ) {
	return dc_buttons( absint( $a['id'] ?? get_the_ID() ) );
} );
