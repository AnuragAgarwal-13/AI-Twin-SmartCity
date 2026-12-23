-- PostgreSQL, public.smart_city_data. Run after initial setup in pgAdmin.
SELECT count(*) AS observations, count(DISTINCT "Road_ID") AS roads,
       sum("Vehicle_Count") AS summed_vehicle_counts,
       round(avg("Avg_Speed"), 2) AS mean_speed_kmh
FROM public.smart_city_data;

SELECT "Zone", "Traffic_Density", count(*) AS readings
FROM public.smart_city_data
GROUP BY "Zone", "Traffic_Density" ORDER BY 1, 2;

SELECT "Hour", round(avg("Avg_Speed"), 2) AS mean_speed_kmh,
       round(avg("Vehicle_Count"), 2) AS mean_vehicle_count
FROM public.smart_city_data GROUP BY "Hour" ORDER BY "Hour";

SELECT "Weather", round(avg("Temperature")::numeric, 2) AS mean_temp,
       round(avg("AQI"), 2) AS mean_aqi
FROM public.smart_city_data GROUP BY "Weather" ORDER BY 1;

SELECT "Zone", count(*) FILTER (WHERE "Leakage" = 'Yes') AS leakage_records,
       count(*) FILTER (WHERE "Power_Outage" = 'Yes') AS outage_records
FROM public.smart_city_data GROUP BY "Zone" ORDER BY 1;

-- Crime incident counts must never be interpreted as road accidents.
SELECT "Crime_Type", sum("Incident_Count") AS incidents
FROM public.smart_city_data GROUP BY "Crime_Type" ORDER BY incidents DESC;
