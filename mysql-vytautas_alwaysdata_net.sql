-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: mysql-vytautas.alwaysdata.net
-- Generation Time: Dec 12, 2026 at 08:31 PM
-- Server version: 11.8.10-MariaDB
-- PHP Version: 8.4.28

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `vytautas_sportois`
--
CREATE DATABASE IF NOT EXISTS `vytautas_sportois` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_uca1400_ai_ci;
USE `vytautas_sportois`;

-- --------------------------------------------------------

--
-- Table structure for table `Apklausos`
--

CREATE TABLE `Apklausos` (
  `uzpildymo_data` date NOT NULL,
  `megstamas_laikas` varchar(255) NOT NULL,
  `megstama_treniruotė` varchar(255) NOT NULL,
  `treniruocių_daznis` int(11) NOT NULL,
  `komentaras` varchar(255) DEFAULT NULL,
  `id_Apklausa` int(11) NOT NULL,
  `fk_Naudotojas` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `Auth_challenges`
--

CREATE TABLE `Auth_challenges` (
  `token_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `user_id` int(11) NOT NULL,
  `email` varchar(255) NOT NULL,
  `phone` varchar(16) NOT NULL,
  `password_fingerprint` char(64) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
  `method` enum('sms','demo') NOT NULL,
  `verification_sid` char(34) CHARACTER SET ascii COLLATE ascii_general_ci DEFAULT NULL,
  `attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `send_count` tinyint(3) UNSIGNED NOT NULL DEFAULT 1,
  `consumed` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `last_sent_at` datetime NOT NULL DEFAULT current_timestamp(),
  `expires_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `Auth_challenges`
--

INSERT INTO `Auth_challenges` (`token_hash`, `user_id`, `email`, `phone`, `password_fingerprint`, `method`, `verification_sid`, `attempts`, `send_count`, `consumed`, `created_at`, `last_sent_at`, `expires_at`) VALUES
('0bd8817f1464727221b8cf41c405189891b2150f936440f5ae3d0e9337fd0d50', 2, 'treneris@example.test', '', '29cd67be931c53dd39cc934f66814c322d6309f8fab4abcb9fb06b942435e0c0', 'demo', NULL, 0, 1, 1, '2026-12-11 18:49:16', '2026-12-11 18:49:16', '2026-12-11 18:59:16'),
('137e2fd661bfff8402f0b11259648f0cbe38f09764f8a8ab1aa6c2b42b8e7412', 7, 'vytautas759@gmail.com', '+37061304234', 'f2c01487de9b58c4d3cc0b91318c5c9471f38c00f8ca5cac1588efdd00142044', 'sms', 'VEdb6a8e339e3160f4cf16da67cd8aba67', 0, 1, 1, '2026-12-12 15:10:39', '2026-12-12 15:10:39', '2026-12-12 15:20:39'),
('170d4fd6a14aa501ba8b5de9ca22fb1da9f821ae03125f586c6d3981d78a0d58', 1, 'admin@example.test', '', '41bc323c1628e9bb217259daf6cd859bd333b1998b75740addf42174324b384a', 'demo', NULL, 0, 1, 1, '2026-12-11 18:30:28', '2026-12-11 18:30:28', '2026-12-11 18:40:28'),
('230a00f95cbbccbe3884ba76375d3d8db395595a161c6d4a13f22ddb5cf5a206', 3, 'naudotojas@example.test', '', '3166cb3a393a82a375af96aebfe7a9134ea5e2351af06251999dfb6cce76acb1', 'demo', NULL, 0, 1, 1, '2026-12-12 15:10:17', '2026-12-12 15:10:17', '2026-12-12 15:20:17'),
('231074a775a444919d229de9b56f4c7cdf2ceea4ecced2a91f1a174c59f0d883', 7, 'vytautas759@gmail.com', '+37061304234', 'f2c01487de9b58c4d3cc0b91318c5c9471f38c00f8ca5cac1588efdd00142044', 'sms', 'VEdba7ad38ebccac6edf57ffa39675ed3f', 0, 1, 1, '2026-12-11 19:01:48', '2026-12-11 19:01:48', '2026-12-11 19:11:48'),
('4037a3ee924492235412f66e22aa526c6c6c74f683920966700930cb705f973f', 8, 'treneris2@example.test', '', 'ede8343b0720d81878d88a70cbc5f0e5d562313a8fd1447d9d6ca540a056c7f4', 'demo', NULL, 0, 1, 1, '2026-12-11 18:54:57', '2026-12-11 18:54:57', '2026-12-11 19:04:57'),
('4568d674ad0fde759d785f0c64f94b0396cfdbc69af10a7d6ad8d0c556dbebbd', 7, 'vytautas759@gmail.com', '+37061304234', 'f2c01487de9b58c4d3cc0b91318c5c9471f38c00f8ca5cac1588efdd00142044', 'sms', 'VE018744a0292b042c375333456128ed40', 0, 1, 1, '2026-12-11 18:36:39', '2026-12-11 18:36:39', '2026-12-11 18:46:39'),
('7da346676d513a883f08cb1d00fa13a15142597014a879e61d1bb1f7daa05af8', 1, 'admin@example.test', '', '41bc323c1628e9bb217259daf6cd859bd333b1998b75740addf42174324b384a', 'demo', NULL, 0, 1, 1, '2026-12-11 18:48:47', '2026-12-11 18:48:47', '2026-12-11 18:58:47'),
('e3517c58cd481ec632a8dfcaabfc9f19a42e405efc6ccccdec143ddc6892c77a', 2, 'treneris@example.test', '', '29cd67be931c53dd39cc934f66814c322d6309f8fab4abcb9fb06b942435e0c0', 'demo', NULL, 0, 1, 1, '2026-12-12 15:53:27', '2026-12-12 15:53:27', '2026-12-12 16:03:27'),
('ebaca5c9c22d01bccb6ff9ed565957ea748484914783f33ebb99277eb495e820', 7, 'vytautas759@gmail.com', '+37061304234', 'f2c01487de9b58c4d3cc0b91318c5c9471f38c00f8ca5cac1588efdd00142044', 'sms', 'VEc3523bfc6ef00b7a1cab4b1a0d9ac2e0', 0, 1, 1, '2026-12-12 15:28:46', '2026-12-12 15:28:46', '2026-12-12 15:38:46');

-- --------------------------------------------------------

--
-- Table structure for table `Auth_sessions`
--

CREATE TABLE `Auth_sessions` (
  `token_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `user_id` int(11) NOT NULL,
  `expires_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `Mokejimai`
--

CREATE TABLE `Mokejimai` (
  `data` date NOT NULL,
  `suma` float NOT NULL,
  `operacijos_nr` varchar(255) NOT NULL,
  `valiuta` varchar(255) NOT NULL,
  `busena` int(11) NOT NULL,
  `id_Mokejimas` int(11) NOT NULL,
  `fk_Saskaita` int(11) NOT NULL,
  `fk_Mokejimo_metodas` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `Mokejimo_busena`
--

CREATE TABLE `Mokejimo_busena` (
  `id_Mokejimo_busena` int(11) NOT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `Mokejimo_busena`
--

INSERT INTO `Mokejimo_busena` (`id_Mokejimo_busena`, `name`) VALUES
(1, 'laukiama'),
(2, 'apmokėta'),
(3, 'atmesta'),
(4, 'grąžinta');

-- --------------------------------------------------------

--
-- Table structure for table `Mokejimo_metodai`
--

CREATE TABLE `Mokejimo_metodai` (
  `vardas_pavardė` varchar(255) NOT NULL,
  `korteles_nr` varchar(255) NOT NULL,
  `galiojimo_data` date NOT NULL,
  `numatytasis` tinyint(1) NOT NULL,
  `aktyvus` tinyint(1) NOT NULL,
  `id_Mokejimo_metodas` int(11) NOT NULL,
  `saugos_kodas` varchar(255) NOT NULL,
  `fk_Naudotojas` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `Narystes`
--

CREATE TABLE `Narystes` (
  `kaina` float NOT NULL,
  `pavadinimas` varchar(255) NOT NULL,
  `treniruotes` tinyint(1) NOT NULL,
  `aktyvi` tinyint(1) NOT NULL,
  `id_Naryste` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `Narystes_busena`
--

CREATE TABLE `Narystes_busena` (
  `id_Narystes_busena` int(11) NOT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `Narystes_busena`
--

INSERT INTO `Narystes_busena` (`id_Narystes_busena`, `name`) VALUES
(1, 'aktyvi'),
(2, 'pasibaigusi'),
(3, 'nutraukta'),
(4, 'sustabdyta');

-- --------------------------------------------------------

--
-- Table structure for table `Naudotojai`
--

CREATE TABLE `Naudotojai` (
  `vardas` varchar(255) NOT NULL,
  `pavarde` varchar(255) NOT NULL,
  `gimimo_data` date NOT NULL,
  `slaptazodzio_hash` varchar(255) NOT NULL,
  `el_pastas` varchar(255) NOT NULL,
  `slapyvardis` varchar(255) DEFAULT NULL,
  `telefono_nr` varchar(255) NOT NULL,
  `registracijos_data` date NOT NULL,
  `aktyvus` tinyint(1) NOT NULL,
  `role` int(11) NOT NULL,
  `id_Naudotojas` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `Naudotojai`
--

INSERT INTO `Naudotojai` (`vardas`, `pavarde`, `gimimo_data`, `slaptazodzio_hash`, `el_pastas`, `slapyvardis`, `telefono_nr`, `registracijos_data`, `aktyvus`, `role`, `id_Naudotojas`) VALUES
('Testinis', 'Administratorius', '1995-01-01', 'scrypt$1b58803ee2c9115ef43f0587c5af6803$48c3e1e28269ab2c3a9bbbe6b0c2e95f082240d119931d8e28b8f5ca12c4eb3b984146123d20df466f4f66b7522551ca5251c82a886bec1a8df3eb93902aea78', 'admin@example.test', NULL, '+37060000000', '2026-12-06', 1, 2, 1),
('Testinis', 'Treneris', '1995-01-01', 'scrypt$1bc197be13f2ddeb5e3115f8069d0da8$f63fb45c70ef583f95c8764f3fef63cb0019afb5ad1394c1a5ade0b27d299e134daed8ab7180b985ebe1e67b8b54f2f797a881b19ba86e57b96ef2f82b94ebd5', 'treneris@example.test', NULL, '+37060000000', '2026-12-06', 1, 1, 2),
('Testinis', 'Klientas', '1995-01-01', 'scrypt$383360def165d2fd8d58fc68443d46ac$f4cec58ac659630a94f083445a04cb18514db9951c3a0c40011aff109de714f6f51b6ff7fea9373320aa5675452786b51e90c8ed0bb694de21dbbc6cdf3f2d8b', 'naudotojas@example.test', NULL, '+37060000000', '2026-12-06', 1, 3, 3),
('Vytautas', 'Jūrelė', '2005-04-18', 'scrypt$9c3e05746acc32e3b7b3149c1feb90cb$8a7c679817efa610ee4d2d5bd2b386140d7d73fe67396e4845118b35d135a03e47a211a92606f3bca4719bb918f8f436ea254070dc27e9a454c029116c7e46c5', 'vytautas759@gmail.com', NULL, '+37061304234', '2026-12-11', 1, 3, 7),
('Jonas', 'Jonaitis', '1998-05-15', 'scrypt$ae792ba6ceed0deeaa84b2acf12e7080$d817cac00e385ef3aa4dffa1c5d96676fa26188e996a985dffe1db4be8de5baa3e5a52dd0c129b149ef7b9f38dd8a7d52e8cfc41506bde54a64372a3de864312', 'treneris2@example.test', NULL, '+37061234567', '2026-12-11', 1, 1, 8);

-- --------------------------------------------------------

--
-- Table structure for table `Naudotoju_narystes`
--

CREATE TABLE `Naudotoju_narystes` (
  `pradzios_data` date NOT NULL,
  `pabaigos_data` date NOT NULL,
  `nutraukimo_data` date DEFAULT NULL,
  `narystes_busena` int(11) NOT NULL,
  `id_Naudotojo_naryste` int(11) NOT NULL,
  `fk_Naryste` int(11) NOT NULL,
  `fk_Naudotojas` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `Registracijos`
--

CREATE TABLE `Registracijos` (
  `registracijos_data` date NOT NULL,
  `dalyvavo` tinyint(1) NOT NULL,
  `atsaukimo_data` date DEFAULT NULL,
  `pastaba` varchar(255) DEFAULT NULL,
  `busena` int(11) NOT NULL,
  `id_Registracija` int(11) NOT NULL,
  `fk_Naudotojas` int(11) NOT NULL,
  `fk_Treniruote` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `Registracijos_busena`
--

CREATE TABLE `Registracijos_busena` (
  `id_Registracijos_busena` int(11) NOT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `Registracijos_busena`
--

INSERT INTO `Registracijos_busena` (`id_Registracijos_busena`, `name`) VALUES
(1, 'registruota'),
(2, 'patvirtinta'),
(3, 'atšaukta');

-- --------------------------------------------------------

--
-- Table structure for table `Rekomendacijos`
--

CREATE TABLE `Rekomendacijos` (
  `sukurimo_data` date NOT NULL,
  `ivertinimas` float DEFAULT NULL,
  `perziureta` tinyint(1) NOT NULL,
  `galiojimas` date DEFAULT NULL,
  `id_Rekomendacija` int(11) NOT NULL,
  `komentaras` varchar(255) DEFAULT NULL,
  `fk_Naudotojas` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `Role`
--

CREATE TABLE `Role` (
  `id_Role` int(11) NOT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `Role`
--

INSERT INTO `Role` (`id_Role`, `name`) VALUES
(1, 'treneris'),
(2, 'administratorius'),
(3, 'klientas');

-- --------------------------------------------------------

--
-- Table structure for table `Saskaitos`
--

CREATE TABLE `Saskaitos` (
  `suma` float NOT NULL,
  `numeris` varchar(255) NOT NULL,
  `israsymo_data` date NOT NULL,
  `terminas` date NOT NULL,
  `aprasymas` varchar(255) DEFAULT NULL,
  `busena` int(11) NOT NULL,
  `id_Saskaita` int(11) NOT NULL,
  `fk_Naudotojas` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `Saskaitos_busena`
--

CREATE TABLE `Saskaitos_busena` (
  `id_Saskaitos_busena` int(11) NOT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `Saskaitos_busena`
--

INSERT INTO `Saskaitos_busena` (`id_Saskaitos_busena`, `name`) VALUES
(1, 'apmokėta'),
(2, 'neapmokėta'),
(3, 'veluojanti'),
(4, 'atšaukta');

-- --------------------------------------------------------

--
-- Table structure for table `Treniruotes`
--

CREATE TABLE `Treniruotes` (
  `pradzia` datetime NOT NULL,
  `pabaiga` datetime NOT NULL,
  `vietu_sk` int(11) NOT NULL,
  `kaina` float DEFAULT NULL,
  `pavadinimas` varchar(255) NOT NULL,
  `sale` varchar(255) NOT NULL,
  `aprasymas` varchar(255) NOT NULL,
  `tipas` int(11) NOT NULL,
  `id_Treniruote` int(11) NOT NULL,
  `fk_Naudotojas` int(11) NOT NULL,
  `atsaukta` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `Treniruotes`
--

INSERT INTO `Treniruotes` (`pradzia`, `pabaiga`, `vietu_sk`, `kaina`, `pavadinimas`, `sale`, `aprasymas`, `tipas`, `id_Treniruote`, `fk_Naudotojas`, `atsaukta`) VALUES
('2026-12-31 10:00:00', '2026-12-31 12:00:00', 50, NULL, 'testas', 'hyrox sale', 'testas', 1, 1, 2, 1);

-- --------------------------------------------------------

--
-- Table structure for table `Treniruotes_tipas`
--

CREATE TABLE `Treniruotes_tipas` (
  `id_Treniruotes_tipas` int(11) NOT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `Treniruotes_tipas`
--

INSERT INTO `Treniruotes_tipas` (`id_Treniruotes_tipas`, `name`) VALUES
(1, 'grupinė'),
(2, 'individuali');

-- --------------------------------------------------------

--
-- Table structure for table `Tvarkarasciai`
--

CREATE TABLE `Tvarkarasciai` (
  `savaites_pradzia` date NOT NULL,
  `savaites_pabaiga` date NOT NULL,
  `sukurtas_automatiskai` tinyint(1) NOT NULL,
  `sukurimo_data` date NOT NULL,
  `id_Tvarkarastis` int(11) NOT NULL,
  `fk_Naudotojas` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `Tvarkarascio_busena`
--

CREATE TABLE `Tvarkarascio_busena` (
  `id_Tvarkarascio_busena` int(11) NOT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `Tvarkarascio_busena`
--

INSERT INTO `Tvarkarascio_busena` (`id_Tvarkarascio_busena`, `name`) VALUES
(1, 'suplanuota'),
(2, 'įvykdyta'),
(3, 'atšaukta');

-- --------------------------------------------------------

--
-- Table structure for table `Tvarkarascio_irasai`
--

CREATE TABLE `Tvarkarascio_irasai` (
  `data` date NOT NULL,
  `pradzios_laikas` varchar(255) NOT NULL,
  `pabaigos_laikas` varchar(255) NOT NULL,
  `busena` int(11) NOT NULL,
  `id_Tvarkarascio_irasas` int(11) NOT NULL,
  `fk_Treniruotė` int(11) NOT NULL,
  `fk_Tvarkarastis` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `Apklausos`
--
ALTER TABLE `Apklausos`
  ADD PRIMARY KEY (`id_Apklausa`),
  ADD UNIQUE KEY `fk_Naudotojas` (`fk_Naudotojas`);

--
-- Indexes for table `Auth_challenges`
--
ALTER TABLE `Auth_challenges`
  ADD PRIMARY KEY (`token_hash`),
  ADD KEY `idx_challenge_user_created` (`user_id`,`created_at`),
  ADD KEY `idx_challenge_created` (`created_at`);

--
-- Indexes for table `Auth_sessions`
--
ALTER TABLE `Auth_sessions`
  ADD PRIMARY KEY (`token_hash`),
  ADD KEY `ix_auth_sessions_expires` (`expires_at`),
  ADD KEY `fk_auth_sessions_user` (`user_id`);

--
-- Indexes for table `Mokejimai`
--
ALTER TABLE `Mokejimai`
  ADD PRIMARY KEY (`id_Mokejimas`),
  ADD UNIQUE KEY `fk_Saskaita` (`fk_Saskaita`),
  ADD KEY `busena` (`busena`),
  ADD KEY `naudojamas` (`fk_Mokejimo_metodas`);

--
-- Indexes for table `Mokejimo_busena`
--
ALTER TABLE `Mokejimo_busena`
  ADD PRIMARY KEY (`id_Mokejimo_busena`);

--
-- Indexes for table `Mokejimo_metodai`
--
ALTER TABLE `Mokejimo_metodai`
  ADD PRIMARY KEY (`id_Mokejimo_metodas`),
  ADD KEY `sukuria` (`fk_Naudotojas`);

--
-- Indexes for table `Narystes`
--
ALTER TABLE `Narystes`
  ADD PRIMARY KEY (`id_Naryste`);

--
-- Indexes for table `Narystes_busena`
--
ALTER TABLE `Narystes_busena`
  ADD PRIMARY KEY (`id_Narystes_busena`);

--
-- Indexes for table `Naudotojai`
--
ALTER TABLE `Naudotojai`
  ADD PRIMARY KEY (`id_Naudotojas`),
  ADD UNIQUE KEY `uq_naudotojai_el_pastas` (`el_pastas`),
  ADD KEY `role` (`role`);

--
-- Indexes for table `Naudotoju_narystes`
--
ALTER TABLE `Naudotoju_narystes`
  ADD PRIMARY KEY (`id_Naudotojo_naryste`),
  ADD KEY `narystes_busena` (`narystes_busena`),
  ADD KEY `būna` (`fk_Naryste`),
  ADD KEY `perka` (`fk_Naudotojas`);

--
-- Indexes for table `Registracijos`
--
ALTER TABLE `Registracijos`
  ADD PRIMARY KEY (`id_Registracija`),
  ADD KEY `busena` (`busena`),
  ADD KEY `atlieka` (`fk_Naudotojas`),
  ADD KEY `pildoma_i` (`fk_Treniruote`);

--
-- Indexes for table `Registracijos_busena`
--
ALTER TABLE `Registracijos_busena`
  ADD PRIMARY KEY (`id_Registracijos_busena`);

--
-- Indexes for table `Rekomendacijos`
--
ALTER TABLE `Rekomendacijos`
  ADD PRIMARY KEY (`id_Rekomendacija`),
  ADD KEY `gauna_rekomendacija` (`fk_Naudotojas`);

--
-- Indexes for table `Role`
--
ALTER TABLE `Role`
  ADD PRIMARY KEY (`id_Role`);

--
-- Indexes for table `Saskaitos`
--
ALTER TABLE `Saskaitos`
  ADD PRIMARY KEY (`id_Saskaita`),
  ADD KEY `busena` (`busena`),
  ADD KEY `gauna_saskaita` (`fk_Naudotojas`);

--
-- Indexes for table `Saskaitos_busena`
--
ALTER TABLE `Saskaitos_busena`
  ADD PRIMARY KEY (`id_Saskaitos_busena`);

--
-- Indexes for table `Treniruotes`
--
ALTER TABLE `Treniruotes`
  ADD PRIMARY KEY (`id_Treniruote`),
  ADD KEY `tipas` (`tipas`),
  ADD KEY `veda` (`fk_Naudotojas`);

--
-- Indexes for table `Treniruotes_tipas`
--
ALTER TABLE `Treniruotes_tipas`
  ADD PRIMARY KEY (`id_Treniruotes_tipas`);

--
-- Indexes for table `Tvarkarasciai`
--
ALTER TABLE `Tvarkarasciai`
  ADD PRIMARY KEY (`id_Tvarkarastis`),
  ADD KEY `turi` (`fk_Naudotojas`);

--
-- Indexes for table `Tvarkarascio_busena`
--
ALTER TABLE `Tvarkarascio_busena`
  ADD PRIMARY KEY (`id_Tvarkarascio_busena`);

--
-- Indexes for table `Tvarkarascio_irasai`
--
ALTER TABLE `Tvarkarascio_irasai`
  ADD PRIMARY KEY (`id_Tvarkarascio_irasas`),
  ADD KEY `busena` (`busena`),
  ADD KEY `nurodo` (`fk_Treniruotė`),
  ADD KEY `susideda_is` (`fk_Tvarkarastis`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `Apklausos`
--
ALTER TABLE `Apklausos`
  MODIFY `id_Apklausa` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `Mokejimai`
--
ALTER TABLE `Mokejimai`
  MODIFY `id_Mokejimas` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `Mokejimo_metodai`
--
ALTER TABLE `Mokejimo_metodai`
  MODIFY `id_Mokejimo_metodas` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `Narystes`
--
ALTER TABLE `Narystes`
  MODIFY `id_Naryste` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `Naudotojai`
--
ALTER TABLE `Naudotojai`
  MODIFY `id_Naudotojas` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `Naudotoju_narystes`
--
ALTER TABLE `Naudotoju_narystes`
  MODIFY `id_Naudotojo_naryste` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `Registracijos`
--
ALTER TABLE `Registracijos`
  MODIFY `id_Registracija` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `Rekomendacijos`
--
ALTER TABLE `Rekomendacijos`
  MODIFY `id_Rekomendacija` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `Saskaitos`
--
ALTER TABLE `Saskaitos`
  MODIFY `id_Saskaita` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `Treniruotes`
--
ALTER TABLE `Treniruotes`
  MODIFY `id_Treniruote` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `Tvarkarasciai`
--
ALTER TABLE `Tvarkarasciai`
  MODIFY `id_Tvarkarastis` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `Tvarkarascio_irasai`
--
ALTER TABLE `Tvarkarascio_irasai`
  MODIFY `id_Tvarkarascio_irasas` int(11) NOT NULL AUTO_INCREMENT;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `Apklausos`
--
ALTER TABLE `Apklausos`
  ADD CONSTRAINT `pildo` FOREIGN KEY (`fk_Naudotojas`) REFERENCES `Naudotojai` (`id_Naudotojas`);

--
-- Constraints for table `Auth_sessions`
--
ALTER TABLE `Auth_sessions`
  ADD CONSTRAINT `fk_auth_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `Naudotojai` (`id_Naudotojas`) ON DELETE CASCADE;

--
-- Constraints for table `Mokejimai`
--
ALTER TABLE `Mokejimai`
  ADD CONSTRAINT `Mokejimai_ibfk_1` FOREIGN KEY (`busena`) REFERENCES `Mokejimo_busena` (`id_Mokejimo_busena`),
  ADD CONSTRAINT `apmokama` FOREIGN KEY (`fk_Saskaita`) REFERENCES `Saskaitos` (`id_Saskaita`),
  ADD CONSTRAINT `naudojamas` FOREIGN KEY (`fk_Mokejimo_metodas`) REFERENCES `Mokejimo_metodai` (`id_Mokejimo_metodas`);

--
-- Constraints for table `Mokejimo_metodai`
--
ALTER TABLE `Mokejimo_metodai`
  ADD CONSTRAINT `sukuria` FOREIGN KEY (`fk_Naudotojas`) REFERENCES `Naudotojai` (`id_Naudotojas`);

--
-- Constraints for table `Naudotojai`
--
ALTER TABLE `Naudotojai`
  ADD CONSTRAINT `Naudotojai_ibfk_1` FOREIGN KEY (`role`) REFERENCES `Role` (`id_Role`);

--
-- Constraints for table `Naudotoju_narystes`
--
ALTER TABLE `Naudotoju_narystes`
  ADD CONSTRAINT `Naudotoju_narystes_ibfk_1` FOREIGN KEY (`narystes_busena`) REFERENCES `Narystes_busena` (`id_Narystes_busena`),
  ADD CONSTRAINT `būna` FOREIGN KEY (`fk_Naryste`) REFERENCES `Narystes` (`id_Naryste`),
  ADD CONSTRAINT `perka` FOREIGN KEY (`fk_Naudotojas`) REFERENCES `Naudotojai` (`id_Naudotojas`);

--
-- Constraints for table `Registracijos`
--
ALTER TABLE `Registracijos`
  ADD CONSTRAINT `Registracijos_ibfk_1` FOREIGN KEY (`busena`) REFERENCES `Registracijos_busena` (`id_Registracijos_busena`),
  ADD CONSTRAINT `atlieka` FOREIGN KEY (`fk_Naudotojas`) REFERENCES `Naudotojai` (`id_Naudotojas`),
  ADD CONSTRAINT `pildoma_i` FOREIGN KEY (`fk_Treniruote`) REFERENCES `Treniruotes` (`id_Treniruote`);

--
-- Constraints for table `Rekomendacijos`
--
ALTER TABLE `Rekomendacijos`
  ADD CONSTRAINT `gauna_rekomendacija` FOREIGN KEY (`fk_Naudotojas`) REFERENCES `Naudotojai` (`id_Naudotojas`);

--
-- Constraints for table `Saskaitos`
--
ALTER TABLE `Saskaitos`
  ADD CONSTRAINT `Saskaitos_ibfk_1` FOREIGN KEY (`busena`) REFERENCES `Saskaitos_busena` (`id_Saskaitos_busena`),
  ADD CONSTRAINT `gauna_saskaita` FOREIGN KEY (`fk_Naudotojas`) REFERENCES `Naudotojai` (`id_Naudotojas`);

--
-- Constraints for table `Treniruotes`
--
ALTER TABLE `Treniruotes`
  ADD CONSTRAINT `Treniruotes_ibfk_1` FOREIGN KEY (`tipas`) REFERENCES `Treniruotes_tipas` (`id_Treniruotes_tipas`),
  ADD CONSTRAINT `veda` FOREIGN KEY (`fk_Naudotojas`) REFERENCES `Naudotojai` (`id_Naudotojas`);

--
-- Constraints for table `Tvarkarasciai`
--
ALTER TABLE `Tvarkarasciai`
  ADD CONSTRAINT `turi` FOREIGN KEY (`fk_Naudotojas`) REFERENCES `Naudotojai` (`id_Naudotojas`);

--
-- Constraints for table `Tvarkarascio_irasai`
--
ALTER TABLE `Tvarkarascio_irasai`
  ADD CONSTRAINT `Tvarkarascio_irasai_ibfk_1` FOREIGN KEY (`busena`) REFERENCES `Tvarkarascio_busena` (`id_Tvarkarascio_busena`),
  ADD CONSTRAINT `nurodo` FOREIGN KEY (`fk_Treniruotė`) REFERENCES `Treniruotes` (`id_Treniruote`),
  ADD CONSTRAINT `susideda_is` FOREIGN KEY (`fk_Tvarkarastis`) REFERENCES `Tvarkarasciai` (`id_Tvarkarastis`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
