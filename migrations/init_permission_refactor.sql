set names utf8mb4;
set foreign_key_checks = 0;

create table `menu` (
  `id` int unsigned not null auto_increment primary key,
  `name` varchar(50) not null,
  `code` varchar(100) not null,
  `path` varchar(200) not null,
  `parent_id` int null,
  `sort` int not null default 0,
  `icon` varchar(50) null,
  `type` varchar(20) not null default 'MENU',
  `hidden` tinyint(1) not null default false,
  `is_enabled` tinyint(1) not null default true,
  `created_at` datetime not null,
  `updated_at` datetime not null
) default character set utf8mb4 engine = InnoDB;
alter table `menu` add index `menu_code_index` (`code`);
alter table `menu` add unique `menu_code_unique` (`code`);
alter table `menu` add index `menu_path_index` (`path`);
alter table `menu` add unique `menu_path_unique` (`path`);

create table `permission` (
  `id` int unsigned not null auto_increment primary key,
  `code` varchar(100) not null,
  `name` varchar(50) not null,
  `module_code` varchar(100) not null,
  `action_code` varchar(50) not null,
  `type` varchar(20) not null default 'ACTION',
  `description` varchar(200) null,
  `sort` int not null default 0,
  `is_enabled` tinyint(1) not null default true,
  `created_at` datetime not null,
  `updated_at` datetime not null
) default character set utf8mb4 engine = InnoDB;
alter table `permission` add index `permission_code_index` (`code`);
alter table `permission` add unique `permission_code_unique` (`code`);

create table `menu_permission` (
  `id` int unsigned not null auto_increment primary key,
  `menu_id` int unsigned not null,
  `permission_id` int unsigned not null,
  `created_at` datetime not null,
  `updated_at` datetime not null
) default character set utf8mb4 engine = InnoDB;
alter table `menu_permission` add index `menu_permission_menu_id_index` (`menu_id`);
alter table `menu_permission` add index `menu_permission_permission_id_index` (`permission_id`);
alter table `menu_permission` add index `menu_permission_menu_id_permission_id_index` (`menu_id`, `permission_id`);

create table `role` (
  `id` int unsigned not null auto_increment primary key,
  `name` varchar(50) not null,
  `code` varchar(50) not null,
  `description` varchar(200) null,
  `is_super_admin` tinyint(1) not null default false,
  `created_at` datetime not null,
  `updated_at` datetime not null
) default character set utf8mb4 engine = InnoDB;
alter table `role` add index `role_code_index` (`code`);
alter table `role` add unique `role_code_unique` (`code`);

create table `role_permission` (
  `id` int unsigned not null auto_increment primary key,
  `role_id` int unsigned not null,
  `permission_id` int unsigned not null,
  `created_at` datetime not null,
  `updated_at` datetime not null
) default character set utf8mb4 engine = InnoDB;
alter table `role_permission` add index `role_permission_role_id_index` (`role_id`);
alter table `role_permission` add index `role_permission_permission_id_index` (`permission_id`);
alter table `role_permission` add index `role_permission_role_id_permission_id_index` (`role_id`, `permission_id`);

create table `user` (
  `id` int unsigned not null auto_increment primary key,
  `username` varchar(255) not null,
  `password` varchar(255) not null,
  `email` varchar(255) null,
  `created_at` datetime not null,
  `updated_at` datetime not null
) default character set utf8mb4 engine = InnoDB;

create table `user_role` (
  `id` int unsigned not null auto_increment primary key,
  `user_id` int unsigned not null,
  `role_id` int unsigned not null,
  `created_at` datetime not null,
  `updated_at` datetime not null
) default character set utf8mb4 engine = InnoDB;
alter table `user_role` add index `user_role_user_id_index` (`user_id`);
alter table `user_role` add index `user_role_role_id_index` (`role_id`);
alter table `user_role` add index `user_role_user_id_role_id_index` (`user_id`, `role_id`);

set foreign_key_checks = 1;
