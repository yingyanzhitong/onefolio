ALTER TABLE customers ADD COLUMN deleted_at BIGINT NOT NULL DEFAULT 0;
CREATE INDEX customers_active ON customers(tenant_id,id) WHERE deleted_at=0;
ALTER TABLE schedules ADD FOREIGN KEY(tenant_id,customer_id) REFERENCES customers(tenant_id,id);
