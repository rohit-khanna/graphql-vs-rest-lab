-- Quick check that the seed worked.
-- Expected: customers 200, device_models 15, technicians 12, devices 1000, alerts 5000.

SELECT 'customers' AS table_name, count(*) AS row_count FROM customers
UNION ALL SELECT 'device_models', count(*) FROM device_models
UNION ALL SELECT 'technicians',   count(*) FROM technicians
UNION ALL SELECT 'devices',       count(*) FROM devices
UNION ALL SELECT 'alerts',        count(*) FROM alerts;

-- Every device must have exactly 5 alerts. Expected: 0.
SELECT count(*) AS devices_without_5_alerts
FROM devices d
WHERE (SELECT count(*) FROM alerts a WHERE a.device_id = d.id) <> 5;
