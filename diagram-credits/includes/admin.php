<?php
/** Shop owner's side: fields on the product page, and a page to look up a licence code. */
defined( 'ABSPATH' ) || exit;

add_filter( 'woocommerce_product_data_tabs', function ( $t ) {
	$t['dc'] = array( 'label' => __( 'Credits and files', 'diagram-credits' ), 'target' => 'dc_panel', 'class' => array(), 'priority' => 12 );
	return $t;
} );
add_action( 'post_edit_form_tag', function ( $post ) {
	if ( 'product' === $post->post_type ) {
		echo ' enctype="multipart/form-data"';
	}
} );
add_action( 'woocommerce_product_data_panels', function () {
	global $post;
	$have = dc_files( $post->ID );
	$rows = array( 'full' => __( 'Full diagram', 'diagram-credits' ), 'anki' => __( 'Anki-ready', 'diagram-credits' ) );
	echo '<div id="dc_panel" class="panel woocommerce_options_panel hidden">';
	wp_nonce_field( 'dc_save', 'dc_nonce' );
	echo '<div class="options_group"><p class="form-field"><strong>' . esc_html__( 'Files customers can download', 'diagram-credits' ) . '</strong></p>';
	foreach ( $rows as $k => $label ) {
		$f = $have[ $k ] ?? array();
		echo '<p class="form-field"><label>' . esc_html( $label ) . '</label><input type="file" name="dc_file_' . esc_attr( $k ) . '" accept="image/png,image/jpeg,image/webp"> ' . ( ! empty( $f['file'] ) ? '<span class="description">' . esc_html__( 'Saved. Choose a file only to replace it.', 'diagram-credits' ) . '</span>' : '' ) . '</p>'
			. '<p class="form-field"><label>' . esc_html( sprintf( /* translators: %s: file */ __( '%s: credits', 'diagram-credits' ), $label ) ) . '</label><input type="number" class="short" min="0" name="dc_cost_' . esc_attr( $k ) . '" value="' . esc_attr( $f['cost'] ?? ( 'full' === $k ? 0 : 1 ) ) . '"> <span class="description">' . esc_html__( '0 means free with an account.', 'diagram-credits' ) . '</span></p>';
	}
	echo '</div><div class="options_group">';
	woocommerce_wp_text_input( array( 'id' => '_dc_credits', 'label' => __( 'Credits in this pack', 'diagram-credits' ), 'type' => 'number', 'custom_attributes' => array( 'min' => 0 ), 'description' => __( 'Only for credit packs. Leave empty for diagrams.', 'diagram-credits' ) ) );
	echo '</div></div>';
} );
add_action( 'woocommerce_process_product_meta', function ( $id ) {
	if ( ! wp_verify_nonce( sanitize_key( $_POST['dc_nonce'] ?? '' ), 'dc_save' ) || ! current_user_can( 'edit_post', $id ) ) {
		return;
	}
	update_post_meta( $id, '_dc_credits', absint( $_POST['_dc_credits'] ?? 0 ) );
	$f   = dc_files( $id );
	$new = false;
	foreach ( array( 'full' => 'Full diagram', 'anki' => 'Anki-ready' ) as $k => $label ) {
		$up = $_FILES[ "dc_file_$k" ] ?? null;
		if ( $up && UPLOAD_ERR_OK === $up['error'] && is_uploaded_file( $up['tmp_name'] ) ) {
			$name = dc_store( $up['tmp_name'] );
			if ( is_wp_error( $name ) ) {
				WC_Admin_Meta_Boxes::add_error( $label . ': ' . $name->get_error_message() );
			} else {
				if ( ! empty( $f[ $k ]['file'] ) ) {
					wp_delete_file( dc_vault_dir() . '/' . basename( $f[ $k ]['file'] ) );
				}
				$f[ $k ]['file'] = $name;
				$new             = $new || 'full' === $k;
			}
		}
		if ( ! empty( $f[ $k ]['file'] ) ) {
			$f[ $k ]['label'] = $f[ $k ]['label'] ?? $label;
			$f[ $k ]['cost']  = absint( $_POST[ "dc_cost_$k" ] ?? 0 );
		}
	}
	update_post_meta( $id, '_dc_files', $f );
	if ( $new ) {
		dc_make_preview( $id );
	}
} );

add_action( 'admin_menu', function () {
	add_submenu_page( 'woocommerce', __( 'Licence codes', 'diagram-credits' ), __( 'Licence codes', 'diagram-credits' ), 'manage_woocommerce', 'dc-licences', 'dc_licence_page' );
}, 60 );

function dc_licence_page() {
	global $wpdb;
	if ( ! current_user_can( 'manage_woocommerce' ) ) {
		return;
	}
	if ( isset( $_POST['dc_uid'] ) && check_admin_referer( 'dc_account' ) ) {
		$uid = absint( $_POST['dc_uid'] );
		if ( isset( $_POST['dc_block'] ) ) {
			get_user_meta( $uid, '_dc_blocked', true ) ? delete_user_meta( $uid, '_dc_blocked' ) : update_user_meta( $uid, '_dc_blocked', 1 );
		} elseif ( isset( $_POST['dc_add'] ) && (int) $_POST['dc_n'] ) {
			dc_move( $uid, (int) $_POST['dc_n'], 'manual', wp_generate_uuid4(), 'Changed by the shop' );
		}
	}
	$q = sanitize_text_field( wp_unslash( $_GET['code'] ?? '' ) );
	echo '<div class="wrap"><h1>' . esc_html__( 'Licence codes', 'diagram-credits' ) . '</h1><p>' . esc_html__( 'Found a diagram shared online? Type the code or email printed on it to see whose copy it is.', 'diagram-credits' ) . '</p>'
		. '<form><input type="hidden" name="page" value="dc-licences"><input type="search" name="code" class="regular-text" placeholder="DGM-XXXX-XXXX" value="' . esc_attr( $q ) . '"> <button class="button button-primary">' . esc_html__( 'Find account', 'diagram-credits' ) . '</button></form>';
	if ( $q ) {
		$u   = is_email( $q ) ? get_user_by( 'email', $q ) : get_userdata( dc_user_by_licence( $q ) );
		if ( ! $u ) {
			echo '<div class="notice notice-warning inline"><p>' . esc_html__( 'No account has this code. Check for a typing mistake.', 'diagram-credits' ) . '</p></div></div>';
			return;
		}
		$off = get_user_meta( $u->ID, '_dc_blocked', true );
		echo '<h2>' . esc_html( $u->display_name ) . '</h2><table class="widefat striped" style="max-width:760px"><tbody>';
		foreach ( array( 'Email' => $u->user_email, 'Licence code' => dc_licence( $u->ID ), 'Credits' => dc_balance( $u->ID ), 'Joined' => get_date_from_gmt( $u->user_registered, 'j M Y' ), 'Downloads' => $off ? 'Paused' : 'Allowed' ) as $a => $b ) {
			echo '<tr><td style="width:180px"><strong>' . esc_html( $a ) . '</strong></td><td>' . esc_html( $b ) . '</td></tr>';
		}
		echo '</tbody></table><form method="post" style="margin:16px 0">';
		wp_nonce_field( 'dc_account' );
		echo '<input type="hidden" name="dc_uid" value="' . (int) $u->ID . '"><button class="button" name="dc_block" value="1">' . esc_html( $off ? __( 'Allow downloads again', 'diagram-credits' ) : __( 'Pause downloads', 'diagram-credits' ) ) . '</button> &nbsp; <input type="number" name="dc_n" value="1" style="width:80px"> <button class="button" name="dc_add" value="1">' . esc_html__( 'Add credits', 'diagram-credits' ) . '</button></form>';
		$rows = $wpdb->get_results( $wpdb->prepare( "SELECT * FROM {$wpdb->prefix}dc_downloads WHERE user_id = %d ORDER BY id DESC LIMIT 100", $u->ID ) );
		echo '<h2>' . esc_html__( 'Downloads', 'diagram-credits' ) . '</h2><table class="widefat striped" style="max-width:760px"><thead><tr><th>Diagram</th><th>File</th><th>Credits</th><th>When</th></tr></thead><tbody>';
		foreach ( $rows as $r ) {
			echo '<tr><td>' . esc_html( get_the_title( $r->product_id ) ) . '</td><td>' . esc_html( dc_files( $r->product_id )[ $r->file_key ]['label'] ?? $r->file_key ) . '</td><td>' . (int) $r->cost . '</td><td>' . esc_html( get_date_from_gmt( $r->created_at, 'j M Y, H:i' ) ) . '</td></tr>';
		}
		echo ( $rows ? '' : '<tr><td colspan="4">None yet.</td></tr>' ) . '</tbody></table>';
	}
	echo '</div>';
}
