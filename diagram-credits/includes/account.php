<?php
/** What the customer sees: balance, licence code, and everything they have downloaded. */
defined( 'ABSPATH' ) || exit;

add_action( 'init', function () {
	add_rewrite_endpoint( 'my-diagrams', EP_ROOT | EP_PAGES );
	if ( get_option( 'dc_flush' ) ) {
		flush_rewrite_rules( false );
		delete_option( 'dc_flush' );
	}
} );
add_filter( 'woocommerce_get_query_vars', function ( $v ) { return $v + array( 'my-diagrams' => 'my-diagrams' ); } );
add_filter( 'woocommerce_endpoint_my-diagrams_title', function () { return __( 'My diagrams', 'diagram-credits' ); } );
add_filter( 'woocommerce_account_menu_items', function ( $m ) {
	unset( $m['downloads'], $m['edit-address'] ); // Not used: files come from "My diagrams", and no address is asked for.
	return array( 'my-diagrams' => __( 'My diagrams', 'diagram-credits' ) ) + array_diff_key( $m, array( 'dashboard' => 1 ) );
} );
/** The account opens on "My diagrams", not on an empty welcome page. */
add_action( 'woocommerce_account_content', function () {
	if ( is_user_logged_in() && ! WC()->query->get_current_endpoint() ) {
		remove_action( 'woocommerce_account_content', 'woocommerce_account_content' );
		dc_account_page();
	}
}, 1 );
add_filter( 'woocommerce_account_menu_item_classes', function ( $c, $e ) {
	if ( 'my-diagrams' === $e && ! WC()->query->get_current_endpoint() ) {
		$c[] = 'is-active';
	}
	return $c;
}, 10, 2 );
add_action( 'woocommerce_account_my-diagrams_endpoint', 'dc_account_page' );

function dc_account_page() {
	global $wpdb;
	$uid  = get_current_user_id();
	$rows = $wpdb->get_results( $wpdb->prepare( "SELECT product_id, file_key, MAX(created_at) AS at, COUNT(*) AS n FROM {$wpdb->prefix}dc_downloads WHERE user_id = %d GROUP BY product_id, file_key ORDER BY at DESC LIMIT 100", $uid ) );
	$log  = $wpdb->get_results( $wpdb->prepare( "SELECT delta, note, created_at FROM {$wpdb->prefix}dc_ledger WHERE user_id = %d ORDER BY id DESC LIMIT 20", $uid ) );
	echo '<div class="dc-sum"><p><b class="dc-balance">' . (int) dc_balance( $uid ) . '</b> ' . esc_html__( 'credits left', 'diagram-credits' ) . '</p><p><b>' . esc_html( dc_licence( $uid ) ) . '</b> ' . esc_html__( 'your licence code, printed on every download', 'diagram-credits' ) . '</p></div>';
	if ( ! $rows ) {
		echo '<p>' . esc_html__( 'You have no diagrams yet.', 'diagram-credits' ) . ' <a href="' . esc_url( wc_get_page_permalink( 'shop' ) ) . '">' . esc_html__( 'Find your first one', 'diagram-credits' ) . '</a></p>';
		return;
	}
	echo '<h2>' . esc_html__( 'Your diagrams', 'diagram-credits' ) . '</h2><div class="dc-mine">';
	foreach ( $rows as $r ) {
		$f = dc_files( $r->product_id )[ $r->file_key ] ?? null;
		if ( ! $f || 'publish' !== get_post_status( $r->product_id ) ) {
			continue;
		}
		echo '<div class="dc-file">' . get_the_post_thumbnail( $r->product_id, 'thumbnail', array( 'alt' => '' ) ) . '<div><strong><a href="' . esc_url( get_permalink( $r->product_id ) ) . '">' . esc_html( get_the_title( $r->product_id ) ) . '</a></strong><span>' . esc_html( $f['label'] . ', ' . get_date_from_gmt( $r->at, 'j M Y' ) ) . '</span></div>'
			. '<form class="dc-form" method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">' . wp_nonce_field( 'dc_download', '_wpnonce', true, false ) . '<input type="hidden" name="action" value="dc_download"><input type="hidden" name="product" value="' . (int) $r->product_id . '"><input type="hidden" name="file" value="' . esc_attr( $r->file_key ) . '"><button class="dc-btn">' . esc_html__( 'Download again', 'diagram-credits' ) . '</button></form></div>';
	}
	echo '<p class="dc-msg" role="status" hidden></p></div>';
	if ( $log ) {
		echo '<h2>' . esc_html__( 'Credit history', 'diagram-credits' ) . '</h2><table class="dc-log"><tbody>';
		foreach ( $log as $l ) {
			echo '<tr><td>' . esc_html( get_date_from_gmt( $l->created_at, 'j M Y, H:i' ) ) . '</td><td>' . esc_html( $l->note ) . '</td><td>' . ( $l->delta > 0 ? '+' : '&minus;' ) . absint( $l->delta ) . '</td></tr>';
		}
		echo '</tbody></table>';
	}
}

/** After signing in or making an account, go back to the diagram that was being looked at. */
foreach ( array( 'woocommerce_login_form', 'woocommerce_register_form' ) as $dc_hook ) {
	add_action( $dc_hook, function () {
		if ( ! empty( $_GET['dc_back'] ) ) {
			echo '<input type="hidden" name="dc_back" value="' . esc_url( wp_validate_redirect( rawurldecode( wp_unslash( $_GET['dc_back'] ) ), '' ) ) . '">';
		}
	} );
}
foreach ( array( 'woocommerce_login_redirect', 'woocommerce_registration_redirect' ) as $dc_hook ) {
	add_filter( $dc_hook, function ( $url ) {
		return empty( $_POST['dc_back'] ) ? $url : wp_validate_redirect( esc_url_raw( wp_unslash( $_POST['dc_back'] ) ), $url );
	} );
}
/** Ask for a name when an account is made, because the name goes on the download. */
add_action( 'woocommerce_register_form_start', function () {
	echo '<p class="form-row"><label for="dc_name">' . esc_html__( 'Your name (printed on your downloads)', 'diagram-credits' ) . '&nbsp;<span class="required">*</span></label><input type="text" class="input-text" name="dc_name" id="dc_name" autocomplete="name" required value="' . esc_attr( sanitize_text_field( wp_unslash( $_POST['dc_name'] ?? '' ) ) ) . '"></p>';
} );
add_filter( 'woocommerce_process_registration_errors', function ( $e ) {
	if ( '' === trim( sanitize_text_field( wp_unslash( $_POST['dc_name'] ?? '' ) ) ) ) {
		$e->add( 'dc_name', __( 'Please add your name.', 'diagram-credits' ) );
	}
	return $e;
} );
add_action( 'woocommerce_created_customer', function ( $uid ) {
	$n = trim( sanitize_text_field( wp_unslash( $_POST['dc_name'] ?? '' ) ) );
	if ( $n ) {
		$p = explode( ' ', $n, 2 );
		wp_update_user( array( 'ID' => $uid, 'first_name' => $p[0], 'last_name' => $p[1] ?? '', 'display_name' => $n ) );
	}
	dc_licence( $uid );
} );
add_action( 'wp_enqueue_scripts', function () {
	wp_enqueue_script( 'diagram-credits', DC_URL . 'assets/front.js', array(), DC_VERSION, true );
	wp_localize_script( 'diagram-credits', 'dcText', array(
		'working' => __( 'Adding your name…', 'diagram-credits' ),
		'again'   => __( 'Download again', 'diagram-credits' ),
		'yours'   => __( 'Yours', 'diagram-credits' ),
		'lost'    => __( 'The connection dropped. If a credit was used, downloading again is free.', 'diagram-credits' ),
		'title'   => __( 'Your copy is ready', 'diagram-credits' ),
		'save'    => __( 'Save picture', 'diagram-credits' ),
		'close'   => __( 'Close', 'diagram-credits' ),
		'free'    => __( 'No credits used.', 'diagram-credits' ),
		/* translators: 1: credits used 2: credits left */
		'paid'    => __( 'Credits used: %1$s. Credits left: %2$s.', 'diagram-credits' ),
	) );
} );
