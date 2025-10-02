-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3306
-- Generation Time: May 17, 2025 at 10:59 AM
-- Server version: 10.11.10-MariaDB-log
-- PHP Version: 7.2.34

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `u160229678_remotemysql`
--

-- --------------------------------------------------------

--
-- Table structure for table `contact`
--

CREATE TABLE `contact` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `subject` varchar(50) NOT NULL,
  `message` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `status` enum('new','read','replied') NOT NULL DEFAULT 'new'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `masterques`
--

CREATE TABLE `masterques` (
  `dayid` int(255) DEFAULT NULL,
  `p1` text DEFAULT NULL,
  `p2` text DEFAULT NULL,
  `p3` text DEFAULT NULL,
  `p4` text DEFAULT NULL,
  `p5` text DEFAULT NULL,
  `p6` text DEFAULT NULL,
  `p7` text DEFAULT NULL,
  `p8` text DEFAULT NULL,
  `p9` text DEFAULT NULL,
  `p10` text DEFAULT NULL,
  `p11` text DEFAULT NULL,
  `p12` text DEFAULT NULL,
  `p13` text DEFAULT NULL,
  `p14` text DEFAULT NULL,
  `p15` text DEFAULT NULL,
  `p16` text DEFAULT NULL,
  `p17` text DEFAULT NULL,
  `p18` text DEFAULT NULL,
  `p19` text DEFAULT NULL,
  `p20` text DEFAULT NULL,
  `p21` text DEFAULT NULL,
  `p22` text DEFAULT NULL,
  `p23` text DEFAULT NULL,
  `p24` text DEFAULT NULL,
  `p25` text DEFAULT NULL,
  `p26` text DEFAULT NULL,
  `p27` text DEFAULT NULL,
  `p28` text DEFAULT NULL,
  `p29` text DEFAULT NULL,
  `p30` text DEFAULT NULL,
  `p31` text DEFAULT NULL,
  `p32` text DEFAULT NULL,
  `p33` text DEFAULT NULL,
  `p34` text DEFAULT NULL,
  `p35` text DEFAULT NULL,
  `p36` text DEFAULT NULL,
  `p37` text DEFAULT NULL,
  `p38` text DEFAULT NULL,
  `p39` text DEFAULT NULL,
  `p40` text DEFAULT NULL,
  `p41` text DEFAULT NULL,
  `p42` text DEFAULT NULL,
  `p43` text DEFAULT NULL,
  `p44` text DEFAULT NULL,
  `p45` text DEFAULT NULL,
  `p46` text DEFAULT NULL,
  `p47` text DEFAULT NULL,
  `p48` text DEFAULT NULL,
  `p49` text DEFAULT NULL,
  `p50` text DEFAULT NULL,
  `p51` text DEFAULT NULL,
  `p52` text DEFAULT NULL,
  `p53` text DEFAULT NULL,
  `p54` text DEFAULT NULL,
  `p55` text DEFAULT NULL,
  `p56` text DEFAULT NULL,
  `p57` text DEFAULT NULL,
  `p58` text DEFAULT NULL,
  `p59` text DEFAULT NULL,
  `p60` text DEFAULT NULL,
  `p61` text DEFAULT NULL,
  `p62` text DEFAULT NULL,
  `p63` text DEFAULT NULL,
  `p64` text DEFAULT NULL,
  `p65` text DEFAULT NULL,
  `p66` text DEFAULT NULL,
  `p67` text DEFAULT NULL,
  `p68` text DEFAULT NULL,
  `p69` text DEFAULT NULL,
  `p70` text DEFAULT NULL,
  `p71` text DEFAULT NULL,
  `p72` text DEFAULT NULL,
  `p73` text DEFAULT NULL,
  `p74` text DEFAULT NULL,
  `p75` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `results`
--

CREATE TABLE `results` (
  `iduser` text DEFAULT NULL,
  `dayid` int(255) DEFAULT NULL,
  `ipadd` text DEFAULT NULL,
  `entertime` text DEFAULT NULL,
  `username` text DEFAULT NULL,
  `userappno` text DEFAULT NULL,
  `mathmcqcorrect` int(255) DEFAULT NULL,
  `mathmcqwrong` int(255) DEFAULT NULL,
  `mathintcorrect` int(255) DEFAULT NULL,
  `mathintwrong` int(255) DEFAULT NULL,
  `chemmcqcorrect` int(255) DEFAULT NULL,
  `chemmcqwrong` int(255) DEFAULT NULL,
  `chemintcorrect` int(255) DEFAULT NULL,
  `chemintwrong` int(255) DEFAULT NULL,
  `phymcqcorrect` int(255) DEFAULT NULL,
  `phymcqwrong` int(255) DEFAULT NULL,
  `phyintcorrect` int(255) DEFAULT NULL,
  `phyintwrong` int(255) DEFAULT NULL,
  `totalphy` int(255) DEFAULT NULL,
  `totalchem` int(255) DEFAULT NULL,
  `totalmath` int(255) DEFAULT NULL,
  `accuracyphy` decimal(5,2) DEFAULT NULL,
  `accuracychem` decimal(5,2) DEFAULT NULL,
  `accuracymath` decimal(5,2) DEFAULT NULL,
  `totalphymarks` int(255) DEFAULT NULL,
  `totalchemmarks` int(255) DEFAULT NULL,
  `totalmathmarks` int(255) DEFAULT NULL,
  `grandtotal` int(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `contact`
--
ALTER TABLE `contact`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `contact`
--
ALTER TABLE `contact`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
