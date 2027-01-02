<?php
/** Credit packs: ordinary WooCommerce products that add credits once the order is paid. */
defined( 'ABSPATH' ) || exit;

function dc_pack_size( $product_id ) {
	return max( 0, (int) get_post_meta( $product_id, '_dc_credits', true ) );
}

/** Add the credits. Safe to call many times: each order line is credited once. */
function dc_credit_order( $order_id ) {
	$order = wc_get_order( $order_id );
	if ( ! $order || ! $order->get_user_id() || ! $order->is_paid() ) {
		return;
	}
	foreach ( $order->get_items() as $item_id => $item ) {
		$n = dc_pack_size( $item->get_product_id() ) * $item->get_quantity();
		if ( $n && dc_move( $order->get_user_id(), $n, 'order', 'item-' . $item_id, sprintf( 'Order %s', $order->get_order_number() ) ) ) {
			wc_add_order_item_meta( $item_id, '_dc_credited', $n, true );
			$order->add_order_note( sprintf( '%d credits added to the customer.', $n ) );
		}
	}
}
foreach ( array( 'woocommerce_payment_complete', 'woocommerce_order_status_processing', 'woocommerce_order_status_completed' ) as $dc_hook ) {
	add_action( $dc_hook, 'dc_credit_order' );
}

/** Nothing to post: an order with only credit packs is finished as soon as it is paid. */
add_filter( 'woocommerce_order_item_needs_processing', function ( $needs, $product ) {
	return dc_pack_size( $product->get_id() ) ? false : $needs;
}, 10, 2 );

/** Refund of a pack takes its credits back. A refund by amount only leaves a note for the shop owner. */
add_action( 'woocommerce_order_refunded', function ( $order_id, $refund_id ) {
	$order  = wc_get_order( $order_id );
	$refund = wc_get_order( $refund_id );
	if ( ! $order || ! $refund || ! $order->get_user_id() ) {
		return;
	}
	$found = false;
	foreach ( $refund->get_items() as $item ) {
		$of = (int) $item->get_meta( '_refunded_item_id' );
		$n  = dc_pack_size( $item->get_product_id() ) * abs( $item->get_quantity() );
		if ( $n && $of && wc_get_order_item_meta( $of, '_dc_credited', true ) ) {
			$found = true;
			if ( dc_move( $order->get_user_id(), -$n, 'refund', 'refund-' . $refund_id . '-' . $of, sprintf( 'Refund on order %s', $order->get_order_number() ) ) ) {
				$order->add_order_note( sprintf( '%d credits taken back.', $n ) );
			}
		}
	}
	if ( ! $found ) {
		$order->add_order_note( 'Refunded by amount only: credits were not changed. Adjust them by hand if needed.' );
	}
}, 10, 2 );

function dc_cart_has_pack() {
	if ( ! function_exists( 'WC' ) || ! WC()->cart ) {
		return false;
	}
	foreach ( WC()->cart->get_cart() as $line ) {
		if ( dc_pack_size( $line['product_id'] ) ) {
			return true;
		}
	}
	return false;
}

/** Credits belong to an account, so a guest makes one while paying. */
add_filter( 'woocommerce_checkout_registration_enabled', function ( $v ) { return dc_cart_has_pack() ? true : $v; } );
add_filter( 'woocommerce_checkout_registration_required', function ( $v ) { return dc_cart_has_pack() ? true : $v; } );

/** Buying credits should not ask for a street address. */
add_filter( 'woocommerce_checkout_fields', function ( $f ) {
	if ( dc_cart_has_pack() && ! WC()->cart->needs_shipping_address() ) {
		foreach ( array( 'company', 'address_1', 'address_2', 'city', 'state', 'postcode', 'phone' ) as $k ) {
			unset( $f['billing'][ "billing_$k" ] );
		}
		unset( $f['order']['order_comments'] );
		if ( isset( $f['billing']['billing_last_name'] ) ) {
			$f['billing']['billing_last_name']['required'] = false; // Plenty of people have one name.
		}
	}
	return $f;
} );
/** The account already knows the name, so do not ask for it again. */
add_filter( 'woocommerce_checkout_get_value', function ( $v, $key ) {
	$u = wp_get_current_user();
	if ( ! $v && $u->ID && in_array( $key, array( 'billing_first_name', 'billing_last_name' ), true ) ) {
		$v = 'billing_first_name' === $key ? $u->first_name : $u->last_name;
	}
	return $v;
}, 10, 2 );
add_filter( 'woocommerce_enable_order_notes_field', function ( $v ) { return dc_cart_has_pack() ? false : $v; } );

/** "Get credits" buttons: put just that pack in the cart and go straight to paying. */
function dc_buy_url( $product_id ) {
	return wp_nonce_url( add_query_arg( 'dc_buy', $product_id, wc_get_checkout_url() ), 'dc_buy_' . $product_id );
}
add_action( 'template_redirect', function () {
	$id = isset( $_GET['dc_buy'] ) ? absint( $_GET['dc_buy'] ) : 0;
	if ( ! $id || ! dc_pack_size( $id ) ) {
		return;
	}
	if ( ! wp_verify_nonce( sanitize_key( $_GET['_wpnonce'] ?? '' ), 'dc_buy_' . $id ) ) {
		wp_safe_redirect( get_permalink( $id ) );
		exit;
	}
	foreach ( WC()->cart->get_cart() as $key => $line ) {
		if ( dc_pack_size( $line['product_id'] ) ) {
			WC()->cart->remove_cart_item( $key );
		}
	}
	WC()->cart->add_to_cart( $id );
	wc_clear_notices();
	wp_safe_redirect( wc_get_checkout_url() );
	exit;
}, 5 );
