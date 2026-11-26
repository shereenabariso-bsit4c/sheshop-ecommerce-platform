-- SheShop GitHub-safe demo database (MySQL 8.0+)
-- Source: user's Nov 26, 2026 export; sanitized for PUBLIC source control.
-- 7 application tables; 10 categories; 30 products; one local DEMO admin account (id 1).
-- No customer accounts, purchases, cart data, reset tokens or reusable password hashes.
-- The admin record uses an intentionally public DEMO-ONLY password; never deploy this seed on the internet.
-- DEMO LOGIN: admin-test@example.com / SheShopDemo!2026 (localhost only; publicly known).
-- IMPORTANT: This script creates a separate sheshop_github_demo database, not sheshop_db.
-- Import only into a new, separate local database. The setup script checks before import.

CREATE DATABASE IF NOT EXISTS `sheshop_github_demo` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `sheshop_github_demo`;
SET NAMES utf8mb4;
SET TIME_ZONE = '+00:00';

-- categories schema
CREATE TABLE `categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `description` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Public product category seed data (10 records)
INSERT INTO `categories` VALUES (1,'Bags','Bags and bag accessories','2026-11-22 05:02:35'),(2,'Dresses','Dresses and clothing','2026-11-22 05:02:35'),(3,'Tops','Blouses, T-shirts, crop tops, and fashionable tops','2026-11-25 10:19:08'),(4,'Bottoms','Jeans, skirts, shorts, and trousers','2026-11-25 10:22:30'),(5,'Footwear','Sandals, sneakers, heels, flats, and fashionable shoes','2026-11-25 10:23:54'),(6,'Accessories','Belts, sunglasses, scarves, hair clips, and fashion accessories','2026-11-25 10:25:02'),(7,'Jewelry','Earrings, necklaces, bracelets, rings, and fashion jewelry','2026-11-25 10:25:41'),(8,'Outerwear','Jackets, cardigans, blazers, hoodies, and fashionable coats','2026-11-25 10:26:10'),(9,'Activewear','Leggings, sports bras, workout sets, yoga pants, and athletic clothing','2026-11-25 10:26:54'),(10,'Sleepwear','Pajamas, nightgowns, sleep sets, robes, and comfortable loungewear','2026-11-25 10:27:43');

-- users schema
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` varchar(20) NOT NULL DEFAULT 'customer',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Local-only demo admin with publicly known demo credential; never use in production.
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `created_at`) VALUES (1, 'SheShop Admin Updated', 'admin-test@example.com', '$2b$12$uCK7PyUIbI555DSr2yxJnOn0VlUZ9cwhxSio4nKrKlGDlrTa/00SW', 'admin', '2026-11-22 06:35:47');

-- products schema
CREATE TABLE `products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  `description` text,
  `price` decimal(10,2) NOT NULL,
  `stock` int NOT NULL DEFAULT '0',
  `categoryId` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_products_category` (`categoryId`),
  CONSTRAINT `fk_products_category` FOREIGN KEY (`categoryId`) REFERENCES `categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Public product catalog seed data (30 records, original IDs and stocks)
INSERT INTO `products` VALUES (1,'SheShop Pink Bag','Stylish pink handbag',499.00,13,1,'2026-11-13 04:43:08'),(2,'SheShop Floral Dress','Elegant floral dress for everyday wear',899.00,24,2,'2026-11-13 07:52:25'),(5,'SheShop Classic White Blouse','Elegant white blouse for casual and office wear',699.00,25,3,'2026-11-25 10:31:35'),(6,'SheShop Casual Pink Crop Top','Stylish pink crop top for everyday casual wear',449.00,30,3,'2026-11-25 10:32:32'),(7,'SheShop Ribbed Knit Tee','Comfortable fitted knit T-shirt for everyday wear',399.00,35,3,'2026-11-25 10:34:22'),(8,'SheShop Everyday Canvas Tote','Spacious canvas tote bag for daily essentials',549.00,20,1,'2026-11-25 10:34:26'),(9,'SheShop Mini Crossbody Bag','Compact crossbody bag with adjustable strap',799.00,18,1,'2026-11-25 10:34:32'),(10,'SheShop Satin Midi Dress','Elegant satin midi dress for special occasions',1299.00,15,2,'2026-11-25 10:34:43'),(11,'SheShop Puff Sleeve Day Dress','Casual puff sleeve dress with a flattering silhouette',999.00,22,2,'2026-11-25 10:34:51'),(12,'SheShop High Waist Denim Jeans','Classic high-waisted denim jeans for everyday styling',1099.00,25,4,'2026-11-25 10:34:58'),(13,'SheShop Pleated Midi Skirt','Flowy pleated skirt suitable for casual and formal outfits',749.00,20,4,'2026-11-25 10:35:05'),(14,'SheShop Tailored Wide Leg Pants','Comfortable wide-leg trousers with a tailored finish',899.00,18,4,'2026-11-25 10:35:10'),(15,'SheShop Classic White Sneakers','Versatile white sneakers for everyday casual outfits',1499.00,20,5,'2026-11-25 10:35:15'),(16,'SheShop Strappy Flat Sandals','Lightweight flat sandals with comfortable adjustable straps',699.00,30,5,'2026-11-25 10:35:23'),(17,'SheShop Block Heel Pumps','Elegant block heel shoes for work and special occasions',1199.00,16,5,'2026-11-25 10:35:29'),(18,'SheShop Square Frame Sunglasses','Fashionable sunglasses with modern square frames',399.00,35,6,'2026-11-25 10:35:33'),(19,'SheShop Slim Leather Belt','Minimalist adjustable belt for casual and formal outfits',349.00,28,6,'2026-11-25 10:35:39'),(20,'SheShop Pearl Hair Claw','Decorative pearl-style hair claw for effortless hairstyles',199.00,40,6,'2026-11-25 10:35:43'),(21,'SheShop Gold Tone Hoop Earrings','Lightweight gold-tone hoop earrings for everyday styling',299.00,35,7,'2026-11-25 10:35:48'),(22,'SheShop Minimal Pendant Necklace','Elegant pendant necklace with adjustable chain',449.00,25,7,'2026-11-25 10:35:52'),(23,'SheShop Beaded Bracelet Set','Colorful stackable bracelets for fashionable everyday wear',249.00,32,7,'2026-11-25 10:35:58'),(24,'SheShop Cropped Denim Jacket','Trendy cropped denim jacket for casual layered outfits',1299.00,18,8,'2026-11-25 10:36:04'),(25,'SheShop Soft Knit Cardigan','Cozy knitted cardigan for comfortable everyday layering',899.00,22,8,'2026-11-25 10:36:07'),(26,'SheShop Oversized Zip Hoodie','Relaxed-fit hoodie with front zipper and pockets',1099.00,20,8,'2026-11-25 10:36:18'),(27,'SheShop High Rise Yoga Leggings','Stretchable high-waisted leggings for workouts and yoga',699.00,30,9,'2026-11-25 10:36:22'),(28,'SheShop Seamless Sports Bra','Comfortable seamless sports bra for low-impact activities',549.00,28,9,'2026-11-25 10:36:27'),(29,'SheShop Training Shorts','Breathable athletic shorts for gym and outdoor activities',499.00,35,9,'2026-11-25 10:36:31'),(30,'SheShop Cotton Pajama Set','Soft cotton pajama top and shorts for comfortable sleeping',799.00,25,10,'2026-11-25 10:36:36'),(31,'SheShop Satin Sleep Dress','Lightweight satin nightdress for comfortable evening wear',649.00,20,10,'2026-11-25 10:36:41'),(32,'SheShop Cozy Lounge Robe','Soft lightweight robe for relaxing at home',899.00,18,10,'2026-11-25 10:36:45');

-- orders schema
CREATE TABLE `orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `totalAmount` decimal(10,2) NOT NULL,
  `status` varchar(30) NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_orders_user` (`userId`),
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Intentionally empty in the public demo.

-- cart_items schema
CREATE TABLE `cart_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `productId` int NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cart_user_product` (`userId`,`productId`),
  KEY `fk_cart_items_product` (`productId`),
  CONSTRAINT `fk_cart_items_product` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cart_items_user` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_cart_quantity` CHECK ((`quantity` >= 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Intentionally empty in the public demo.

-- order_items schema
CREATE TABLE `order_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `orderId` int NOT NULL,
  `productId` int NOT NULL,
  `productName` varchar(150) NOT NULL,
  `quantity` int NOT NULL,
  `unitPrice` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order` (`orderId`),
  KEY `idx_order_items_product` (`productId`),
  CONSTRAINT `fk_ss_order_items_order` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_ss_order_items_product` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_ss_order_items_quantity` CHECK ((`quantity` >= 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Intentionally empty in the public demo.

-- password_reset_tokens schema
CREATE TABLE `password_reset_tokens` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `tokenHash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `issuedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `expiresAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_password_reset_user` (`userId`),
  UNIQUE KEY `uq_password_reset_hash` (`tokenHash`),
  KEY `idx_password_reset_expiry` (`expiresAt`),
  CONSTRAINT `fk_password_reset_user` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Intentionally empty in the public demo.

-- End of SheShop GitHub-safe demo SQL.
