<?php
/** Credit balances. myCred keeps the balance when it is active; otherwise the plugin's own ledger does. */
defined( 'ABSPATH' ) || exit;

function dc_uses_mycred() {
	return function_exists( 'mycred' ) && function_exists( 'mycred_add' ) && function_exists( 'mycred_subtract' ) && apply_filters( 'dc_use_mycred', true );
}

function dc_balance( $user_id ) {
	global $wpdb;
	if ( ! $user_id ) {
		return 0;
	}
	if ( dc_uses_mycred() ) {
		return (int) floor( (float) mycred()->get_users_balance( $user_id ) );
	}
	return (int) $wpdb->get_var( $wpdb->prepare( "SELECT COALESCE(SUM(delta),0) FROM {$wpdb->prefix}dc_ledger WHERE user_id = %d", $user_id ) );
}

/**
 * Add (or take, when $delta is negative) credits once for a given reason + ref.
 * Returns true if it happened now, false if it had already happened.
 */
function dc_move( $user_id, $delta, $reason, $ref, $note = '' ) {
	global $wpdb;
	$t    = $wpdb->prefix . 'dc_ledger';
	$done = $wpdb->query( $wpdb->prepare(
		"INSERT IGNORE INTO $t (user_id, delta, reason, ref, note, created_at) VALUES (%d, %d, %s, %s, %s, %s)",
		$user_id, $delta, $reason, $ref, mb_substr( $note, 0, 190 ), gmdate( 'Y-m-d H:i:s' )
	) );
	if ( 1 !== (int) $done ) {
		return false;
	}
	if ( dc_uses_mycred() ) {
		$ok = $delta >= 0
			? mycred_add( 'dc_' . $reason, $user_id, $delta, $note )
			: mycred_subtract( 'dc_' . $reason, $user_id, abs( $delta ), $note );
		if ( ! $ok ) { // myCred refused: undo our note of it, so it can be tried again.
			$wpdb->delete( $t, array( 'reason' => $reason, 'ref' => $ref ) );
			return false;
		}
	}
	do_action( 'dc_credits_moved', $user_id, $delta, $reason, $ref );
	return true;
}

/** Run something for one account at a time, so two clicks at once cannot spend the same credit. */
function dc_with_lock( $user_id, callable $work ) {
	global $wpdb;
	$t   = $wpdb->prefix . 'dc_locks';
	$got = false;
	for ( $i = 0; $i < 100 && ! $got; $i++ ) {
		$wpdb->query( $wpdb->prepare( "DELETE FROM $t WHERE user_id = %d AND locked_at < %d", $user_id, time() - 30 ) );
		$got = 1 === (int) $wpdb->query( $wpdb->prepare( "INSERT IGNORE INTO $t (user_id, locked_at) VALUES (%d, %d)", $user_id, time() ) );
		if ( ! $got ) {
			usleep( 60000 );
		}
	}
	if ( ! $got ) {
		return new WP_Error( 'dc_busy', __( 'Another download is still being prepared. Please try again in a moment.', 'diagram-credits' ) );
	}
	try {
		return $work();
	} finally {
		$wpdb->delete( $t, array( 'user_id' => $user_id ), array( '%d' ) );
	}
}

/** One licence code per account. Letters and numbers that are easy to mix up are left out. */
function dc_licence( $user_id ) {
	$code = (string) get_user_meta( $user_id, '_dc_licence', true );
	if ( $code ) {
		return $code;
	}
	$abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
	do {
		$raw = '';
		for ( $i = 0; $i < 8; $i++ ) {
			$raw .= $abc[ random_int( 0, strlen( $abc ) - 1 ) ];
		}
		$code = strtoupper( apply_filters( 'dc_licence_prefix', 'DGM' ) ) . '-' . substr( $raw, 0, 4 ) . '-' . substr( $raw, 4 );
	} while ( dc_user_by_licence( $code ) );
	add_user_meta( $user_id, '_dc_licence', $code, true );
	return (string) get_user_meta( $user_id, '_dc_licence', true );
}

function dc_user_by_licence( $code ) {
	$u = get_users( array( 'meta_key' => '_dc_licence', 'meta_value' => strtoupper( trim( $code ) ), 'number' => 1, 'fields' => 'ID' ) );
	return $u ? (int) $u[0] : 0;
}
