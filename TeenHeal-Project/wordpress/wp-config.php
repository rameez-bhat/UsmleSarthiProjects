<?php
/**
 * The base configuration for WordPress
 *
 * The wp-config.php creation script uses this file during the installation.
 * You don't have to use the web site, you can copy this file to "wp-config.php"
 * and fill in the values.
 *
 * This file contains the following configurations:
 *
 * * Database settings
 * * Secret keys
 * * Database table prefix
 * * Localized language
 * * ABSPATH
 *
 * @link https://wordpress.org/support/article/editing-wp-config-php/
 *
 * @package WordPress
 */

// ** Database settings - You can get this info from your web host ** //
/** The name of the database for WordPress */
define( 'DB_NAME', 'teenheal' );

/** Database username */
define( 'DB_USER', 'root' );

/** Database password */
define( 'DB_PASSWORD', 'Rameez@12' );

/** Database hostname */
define( 'DB_HOST', '127.0.0.1:3306' );

/** Database charset to use in creating database tables. */
define( 'DB_CHARSET', 'utf8' );

/** The database collate type. Don't change this if in doubt. */
define( 'DB_COLLATE', '' );

/**#@+
 * Authentication unique keys and salts.
 *
 * Change these to different unique phrases! You can generate these using
 * the {@link https://api.wordpress.org/secret-key/1.1/salt/ WordPress.org secret-key service}.
 *
 * You can change these at any point in time to invalidate all existing cookies.
 * This will force all users to have to log in again.
 *
 * @since 2.6.0
 */
define( 'AUTH_KEY',          '=5w>n91rw>5jne39P/OZKN}clGW:5f##jj7Y`rd[vm=qHdh?v3%jzhQ0bvfm0%.+' );
define( 'SECURE_AUTH_KEY',   'D<-u*9O7lSkt8MNgkh5B,An~{2cHwB@23TtR0kU@?kk7 (m3Z>@k4y:u/;/a^Rhh' );
define( 'LOGGED_IN_KEY',     '!e_P&9A}Cg*%7.{~r$`>/kt_Xu#Y|16`.B8Q5Iw=V1G#Bm6jA8=hN^jE8?*<kxF.' );
define( 'NONCE_KEY',         'WS47]Q&Xvd=!L*Wl*ay-/98P`ad1m&7mVL!AF3T?*!Hc/qX~?Yebr/*z}95EeP_T' );
define( 'AUTH_SALT',         '/,QNkyW+N8b@6VHA,k;xp)j+5@.W:7*g<jgbw<(o5j5p;$HJKmP%R!0zGW6.PTe3' );
define( 'SECURE_AUTH_SALT',  '}9+pi  !=SB|ptB$jo]pRV#MVb-In.OHOOlATzqL`qJBBpILFH4eZ2tdIm|.p*ai' );
define( 'LOGGED_IN_SALT',    'qW5/j=)8##HwT@p[g7/G],XXHLK.L2^y$r/zV 7erm>sbbYz58JzJ/h5B|(+@~vk' );
define( 'NONCE_SALT',        'An#x^H7U=~W&=s/!5M2h=rGM%Vk:&3(@,#>`XzIst.ZJfRL+Uhf`JYwEXWIyT6^.' );
define( 'WP_CACHE_KEY_SALT', '-UI;sJ9}22C=jD~%Z;tr}pNc9|s6hnEs([v*{gWZ*$s,`{+CN(r/53`;H!Pa9Be?' );


/**#@-*/

/**
 * WordPress database table prefix.
 *
 * You can have multiple installations in one database if you give each
 * a unique prefix. Only numbers, letters, and underscores please!
 */
$table_prefix = 'wp_';

/* Add any custom values between this line and the "stop editing" line. */



/**
 * For developers: WordPress debugging mode.
 *
 * Change this to true to enable the display of notices during development.
 * It is strongly recommended that plugin and theme developers use WP_DEBUG
 * in their development environments.
 *
 * For information on other constants that can be used for debugging,
 * visit the documentation.
 *
 * @link https://wordpress.org/support/article/debugging-in-wordpress/
 */
if ( ! defined( 'WP_DEBUG' ) ) {
	define( 'WP_DEBUG', false );
}

/* That's all, stop editing! Happy publishing. */

/** Absolute path to the WordPress directory. */
if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', __DIR__ . '/' );
}

/** Sets up WordPress vars and included files. */
require_once ABSPATH . 'wp-settings.php';
