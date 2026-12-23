-- Runs once, when the volume is first created
-- Tests get their own database because they empty the tables before each case
-- Plain SQL and not a shell script, because Windows line endings break those
CREATE DATABASE mini_checkout_test;
