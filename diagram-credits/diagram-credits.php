<?php
/**
 * Plugin Name: Diagram Credits
 * Description: Sell credit packs with WooCommerce, spend credits on diagram downloads, and stamp every download with the buyer's name, licence code and the time. Uses myCred for balances when it is active.
 * Version: 0.1.0
 * Author: Jerome Felixraj
 * Requires PHP: 7.4
 * Requires Plugins: woocommerce
 * License: GPL-2.0-or-later
 * Text Domain: diagram-credits
 */
defined( 'ABSPATH' ) || exit;

define( 'DC_VERSION', '0.1.0' );
define( 'DC_PATH', plugin_dir_path( __FILE__ ) );
define( 'DC_URL', plugin_dir_url( __FILE__ ) );

foreach ( array( 'ledger', 'files', 'stamp', 'orders', 'download', 'account', 'admin' ) as $dc_part ) {
	require_once DC_PATH . "includes/$dc_part.php";
}

register_activation_hook( __FILE__, 'dc_install' );
add_action( 'plugins_loaded', function () {
	if ( get_option( 'dc_version' ) !== DC_VERSION ) {
		dc_install();
	}
} );

/** Works with WooCommerce's newer order storage. */
add_action( 'before_woocommerce_init', function () {
	if ( class_exists( '\Automattic\WooCommerce\Utilities\FeaturesUtil' ) ) {
		\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'custom_order_tables', __FILE__, true );
	}
} );

function dc_install() {
	global $wpdb;
	require_once ABSPATH . 'wp-admin/includes/upgrade.php';
	$c = $wpdb->get_charset_collate();
	// The unique key on reason + ref is what stops one payment from ever being credited twice.
	dbDelta( "CREATE TABLE {$wpdb->prefix}dc_ledger (
  id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  user_id bigint(20) unsigned NOT NULL,
  delta int(11) NOT NULL,
  reason varchar(20) NOT NULL,
  ref varchar(60) NOT NULL,
  note varchar(190) NOT NULL DEFAULT '',
  created_at datetime NOT NULL,
  PRIMARY KEY  (id),
  UNIQUE KEY reason_ref (reason,ref),
  KEY user_id (user_id)
) $c;" );
	dbDelta( "CREATE TABLE {$wpdb->prefix}dc_downloads (
  id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  user_id bigint(20) unsigned NOT NULL,
  product_id bigint(20) unsigned NOT NULL,
  file_key varchar(20) NOT NULL,
  cost int(11) NOT NULL DEFAULT 0,
  created_at datetime NOT NULL,
  PRIMARY KEY  (id),
  KEY user_id (user_id)
) $c;" );
	dbDelta( "CREATE TABLE {$wpdb->prefix}dc_locks (
  user_id bigint(20) unsigned NOT NULL,
  locked_at bigint(20) unsigned NOT NULL,
  PRIMARY KEY  (user_id)
) $c;" );
	update_option( 'dc_version', DC_VERSION );
	dc_vault_dir();
	update_option( 'dc_flush', 1 );
}
