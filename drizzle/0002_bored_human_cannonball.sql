CREATE TABLE `community_comments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`authorName` varchar(60) NOT NULL DEFAULT 'Visitante',
	`body` text NOT NULL,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `community_comments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `community_hearts` (
	`visitorHash` varchar(64) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `community_hearts_visitorHash` PRIMARY KEY(`visitorHash`)
);
