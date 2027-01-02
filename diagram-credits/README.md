# Diagram Credits

A WordPress plugin for WooCommerce. Customers buy credit packs, spend credits on picture downloads, and every download is stamped with their name, email, licence code and the time.

## What it does

- **Credit packs** are ordinary WooCommerce products with a "Credits in this pack" field. Credits are added when the order is paid, once per order line.
- **Diagrams** are products with two files. Each file has its own price in credits. `0` means free with an account.
- **The stamp** is drawn on the server when the file is downloaded: a strip at the bottom and faint text across the picture.
- **Licence codes** page under WooCommerce: type a code or email to see the account, its downloads, and pause it.
- **Originals** are kept in a folder with a random name and are never linked to. Set `DC_VAULT` in `wp-config.php` to keep them outside the web folder.

## Tested

WordPress 7.1.5, WooCommerce 10.4.3, PHP 8.3, MariaDB 10.11.

## Not done yet

- The myCred connection is written but has not been run against myCred itself. Without myCred the plugin keeps its own ledger.
- On Nginx, block the `uploads/dc-*` folder in the server settings or use `DC_VAULT`. The `.htaccess` file only works on Apache.

## Licence

GPL-2.0-or-later. The Poppins font is under the SIL Open Font License (see `assets/FONT-LICENSE.txt`).
