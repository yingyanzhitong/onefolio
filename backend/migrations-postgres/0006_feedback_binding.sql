CREATE INDEX feedbacks_images ON feedbacks USING GIN(images jsonb_path_ops);
CREATE FUNCTION check_feedback_images() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE image JSONB;
BEGIN
  IF TG_OP='UPDATE' AND NEW.images IS DISTINCT FROM OLD.images THEN RAISE EXCEPTION 'FEEDBACK_IMAGES_IMMUTABLE'; END IF;
  IF jsonb_typeof(NEW.images)<>'array' OR jsonb_array_length(NEW.images)>3 THEN RAISE EXCEPTION 'FEEDBACK_IMAGES_INVALID'; END IF;
  PERFORM id FROM tenants WHERE id=NEW.tenant_id FOR UPDATE;
  IF (SELECT COUNT(*) FROM jsonb_array_elements(NEW.images))<>(SELECT COUNT(DISTINCT value->>'id') FROM jsonb_array_elements(NEW.images))
    THEN RAISE EXCEPTION 'FEEDBACK_IMAGES_DUPLICATE'; END IF;
  FOR image IN SELECT value FROM jsonb_array_elements(NEW.images) LOOP
    IF jsonb_typeof(image)<>'object' OR image->>'id' IS NULL OR image->>'objectKey' IS NULL
      OR NOT (starts_with(image->>'objectKey','yingji/published/_feedback/'||NEW.tenant_id||'/')
        OR starts_with(image->>'objectKey','yingji/published/'||NEW.tenant_id||'/feedback/'))
      THEN RAISE EXCEPTION 'FEEDBACK_IMAGE_OWNER_MISMATCH'; END IF;
    IF EXISTS(SELECT 1 FROM feedbacks WHERE tenant_id=NEW.tenant_id AND id<>NEW.id AND images @> jsonb_build_array(jsonb_build_object('id',image->>'id')))
      THEN RAISE EXCEPTION 'FEEDBACK_IMAGE_ALREADY_BOUND'; END IF;
  END LOOP;
  RETURN NEW;
END $$;
CREATE TRIGGER check_feedback_images BEFORE INSERT OR UPDATE OF images ON feedbacks
  FOR EACH ROW EXECUTE FUNCTION check_feedback_images();
