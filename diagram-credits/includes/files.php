<?php
/** Original files. They are kept in a folder with a random name and are never linked to directly. */
defined( 'ABSPATH' ) || exit;

function dc_vault_dir() {
	if ( defined( 'DC_VAULT' ) ) {
		$dir = DC_VAULT; // Best: a folder outside the public web folder, set in wp-config.php.
	} else {
		$key = get_option( 'dc_vault_key' );
		if ( ! $key ) {
			$key = strtolower( wp_generate_password( 24, false ) );
			update_option( 'dc_vault_key', $key, false );
		}
		$up  = wp_upload_dir( null, false );
		$dir = $up['basedir'] . '/dc-' . $key;
	}
	if ( ! is_dir( $dir ) ) {
		wp_mkdir_p( $dir );
	}
	if ( ! file_exists( $dir . '/.htaccess' ) ) {
		file_put_contents( $dir . '/.htaccess', "Require all denied\n" );
		file_put_contents( $dir . '/index.php', "<?php // Nothing here.\n" );
	}
	return $dir;
}

/** Files of a diagram: key => label, file, cost. Cost 0 means free with an account. */
function dc_files( $product_id ) {
	$f = get_post_meta( $product_id, '_dc_files', true );
	return is_array( $f ) ? $f : array();
}

function dc_is_diagram( $product_id ) {
	return (bool) array_filter( wp_list_pluck( dc_files( $product_id ), 'file' ) );
}

/** Copy a picture into the vault. Only real pictures are accepted, whatever the name says. */
function dc_store( $path ) {
	$info = @getimagesize( $path );
	$ext  = array( IMAGETYPE_PNG => 'png', IMAGETYPE_JPEG => 'jpg', IMAGETYPE_WEBP => 'webp' );
	if ( ! $info || empty( $ext[ $info[2] ] ) ) {
		return new WP_Error( 'dc_type', __( 'Please use a PNG, JPG or WebP picture.', 'diagram-credits' ) );
	}
	$name = strtolower( wp_generate_password( 32, false ) ) . '.' . $ext[ $info[2] ];
	return copy( $path, dc_vault_dir() . '/' . $name ) ? $name : new WP_Error( 'dc_copy', __( 'The file could not be saved.', 'diagram-credits' ) );
}

/** The public picture is a small copy marked "Preview", so the clean file never reaches the page. */
function dc_make_preview( $product_id ) {
	$files = dc_files( $product_id );
	$first = reset( $files );
	if ( ! $first || empty( $first['file'] ) ) {
		return;
	}
	$src = dc_vault_dir() . '/' . $first['file'];
	$img = dc_open( $src );
	if ( is_wp_error( $img ) ) {
		return;
	}
	$small = imagescale( $img, min( 1000, imagesx( $img ) ), -1, IMG_BICUBIC );
	imagedestroy( $img );
	dc_tile( $small, 'Preview', 0.032, 104 );
	require_once ABSPATH . 'wp-admin/includes/image.php';
	$up   = wp_upload_dir();
	$file = $up['path'] . '/' . wp_unique_filename( $up['path'], sanitize_title( get_the_title( $product_id ) ) . '-preview.png' );
	imagepng( $small, $file, 8 );
	imagedestroy( $small );
	$id = wp_insert_attachment( array( 'post_mime_type' => 'image/png', 'post_title' => get_the_title( $product_id ), 'post_status' => 'inherit' ), $file, $product_id );
	wp_update_attachment_metadata( $id, wp_generate_attachment_metadata( $id, $file ) );
	update_post_meta( $id, '_wp_attachment_image_alt', get_the_title( $product_id ) );
	$old = get_post_thumbnail_id( $product_id );
	set_post_thumbnail( $product_id, $id );
	if ( $old && get_post_meta( $old, '_dc_preview', true ) ) {
		wp_delete_attachment( $old, true );
	}
	update_post_meta( $id, '_dc_preview', 1 );
}
