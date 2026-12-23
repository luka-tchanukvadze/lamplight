-- Runs before the browser tests, because the integration tests leave their own
-- products behind. It checks the name itself, so it can never empty the shop
DO $$
BEGIN
  IF current_database() NOT LIKE '%\_test' THEN
    RAISE EXCEPTION 'Refusing to empty %, it is not a test database', current_database();
  END IF;

  TRUNCATE "order_item", "order", "product";
END
$$;
