alter table users add column google_subject varchar(255);
alter table users add constraint uq_users_google_subject unique (google_subject);
