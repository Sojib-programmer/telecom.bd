
ALTER TABLE public.suppliers DISABLE TRIGGER prevent_supplier_escalation;
ALTER TABLE public.products DISABLE TRIGGER trg_enforce_product_moderation;

UPDATE public.suppliers SET is_verified = true, approval_status = 'approved', availability_active = true
WHERE id = '17c39f2b-1f8a-4108-bc02-8e424796a83b';

INSERT INTO public.categories (slug, name, description, display_order, category_group) VALUES
 ('chargers-cables','Chargers & cables','Wall chargers, car chargers, USB-C, Lightning and micro-USB cables',22,'handsets'),
 ('otg-adapters','OTG & adapters','OTG dongles, audio adapters, card readers and converters',23,'handsets')
ON CONFLICT (slug) DO NOTHING;

WITH s AS (SELECT '17c39f2b-1f8a-4108-bc02-8e424796a83b'::uuid AS seller_id),
c AS (SELECT slug, id FROM public.categories),
d AS (SELECT brand||'|'||model_name AS k, id FROM public.device_models),
v(title, cat, brand, model_key, tier, sku, price, compare_at, stock, img, descr) AS (VALUES
 ('Samsung Galaxy A54 5G 8/256GB — Official','smartphones-new','Samsung','Samsung|Galaxy A54',NULL,'TBD-PH-A54-8256',44500,47900,6,'smartphone','Brand new sealed Galaxy A54 5G with official Bangladesh warranty. Super AMOLED 120Hz, Exynos 1380, 5000mAh. Delivered nationwide, cash on delivery.'),
 ('Samsung Galaxy S23 8/256GB — Official','smartphones-new','Samsung','Samsung|Galaxy S23',NULL,'TBD-PH-S23-8256',89000,95000,3,'smartphone','Sealed Galaxy S23 with official warranty. Snapdragon 8 Gen 2, 120Hz AMOLED, IP68. Inspect the box seal before you pay the courier.'),
 ('Xiaomi Redmi Note 13 8/256GB','smartphones-new','Xiaomi','Xiaomi|Redmi Note 13',NULL,'TBD-PH-RN13-8256',26500,28500,10,'smartphone','New Redmi Note 13 with 108MP camera and 5000mAh battery. Global ROM, Bangla language support, 1 year warranty.'),
 ('Realme C55 6/128GB','smartphones-new','Realme','Realme|Realme C55',NULL,'TBD-PH-C55-6128',18900,20500,12,'smartphone','Budget champion with 64MP camera and 33W fast charge. Sealed pack, official warranty card included.'),
 ('Apple iPhone 13 128GB — Refurbished A grade','smartphones-refurbished','Apple','Apple|iPhone 13',NULL,'TBD-PH-IP13-128R',62000,69000,4,'smartphone','A-grade refurbished iPhone 13, battery health 88%+, no dents or scratches. Face ID and all sensors tested. 7-day replacement guarantee.'),
 ('Apple iPhone 11 64GB — Refurbished','smartphones-refurbished','Apple','Apple|iPhone 11',NULL,'TBD-PH-IP11-64R',34500,39000,7,'smartphone','Refurbished iPhone 11 with original display, battery health 85%+. Fully tested board, no water damage history.'),
 ('Samsung Galaxy A52 8/128GB — Refurbished','smartphones-refurbished','Samsung','Samsung|Galaxy A52',NULL,'TBD-PH-A52-8128R',21500,24000,5,'smartphone','Refurbished A52, original AMOLED panel, minor edge wear. Ideal second device for shop counters.'),
 ('Xiaomi Redmi Note 10 6/128GB — Used','smartphones-used','Xiaomi','Xiaomi|Redmi Note 10',NULL,'TBD-PH-RN10-U',13500,15500,4,'smartphone','Used Redmi Note 10 in good condition, original panel, 90% battery. Charger and cable included.'),
 ('Vivo Y22 4/64GB — Used','smartphones-used','Vivo','Vivo|Vivo Y22',NULL,'TBD-PH-Y22-U',8500,10500,6,'smartphone','Clean used Vivo Y22, no repair history, all functions tested. Cash on delivery across Bangladesh.'),
 ('Nokia 105 Dual SIM Feature Phone','feature-phones','Nokia',NULL,NULL,'TBD-FP-N105',2450,2800,40,'featurephone','Original Nokia 105 with month-long standby, torch and FM radio. Perfect backup handset for field work.'),
 ('Symphony Z45 Feature Phone','feature-phones','Symphony','Symphony|Z45',NULL,'TBD-FP-SZ45',1950,2300,35,'featurephone','Local favourite feature phone with big keypad, dual SIM and loud speaker. Bangla menu supported.'),
 ('Walton Olvio Keypad Phone','feature-phones','Walton',NULL,NULL,'TBD-FP-WOL',1650,1900,28,'featurephone','Durable keypad handset with 2500mAh battery and wireless FM. Made-in-Bangladesh warranty support.'),
 ('Itel it2160 Keypad Phone','feature-phones','Itel',NULL,NULL,'TBD-FP-IT2160',1450,1700,50,'featurephone','Entry-level dual SIM handset with torch, camera and long battery life. Wholesale rate for shops.'),
 ('20W USB-C PD Fast Charger — Original quality','chargers-cables','Generic',NULL,'oem','TBD-CH-PD20',850,1100,120,'charger','20W Power Delivery adapter for iPhone and USB-C Android. Protected against over-voltage, safe housing.'),
 ('33W Xiaomi Turbo Charger','chargers-cables','Xiaomi',NULL,'oem','TBD-CH-MI33',1150,1400,60,'charger','Genuine 33W turbo charger for Redmi Note and Poco series. Includes 3A USB-A output.'),
 ('25W Samsung Super Fast Charger','chargers-cables','Samsung',NULL,'oem','TBD-CH-SS25',1250,1500,55,'charger','25W PPS super fast charger for Galaxy A and S series. Original service-pack unit.'),
 ('USB-C to USB-C Braided Cable 1m','chargers-cables','Generic',NULL,'high_copy','TBD-CB-CC1M',320,450,200,'cable','60W braided USB-C to USB-C cable, tested to 10,000 bends. Bulk pricing available for shops.'),
 ('Lightning to USB-C Cable 1m','chargers-cables','Generic',NULL,'high_copy','TBD-CB-LC1M',420,600,150,'cable','Fast-charge Lightning cable for iPhone 8 to 14. Stable data sync, no error popups.'),
 ('Micro-USB Fast Charging Cable 1m','chargers-cables','Generic',NULL,'copy','TBD-CB-MU1M',180,250,300,'cable','2A micro-USB cable for feature phones and older Android sets. Wholesale carton rates on request.'),
 ('3-in-1 Charging Cable (Type-C + Lightning + Micro)','chargers-cables','Generic',NULL,'copy','TBD-CB-3IN1',380,520,90,'cable','One cable for every counter repair test — Type-C, Lightning and micro-USB heads in a single braided lead.'),
 ('USB-C OTG Adapter (USB 3.0 Female)','otg-adapters','Generic',NULL,'oem','TBD-OTG-C30',240,350,180,'otg','Aluminium USB-C OTG dongle for pen drives, keyboards and flashing tools. Plug-and-play on Android.'),
 ('Micro-USB OTG Adapter','otg-adapters','Generic',NULL,'copy','TBD-OTG-MU',150,220,160,'otg','Micro-USB OTG connector for older handsets and service-box work. Compact, no driver needed.'),
 ('USB-C to 3.5mm Audio Adapter','otg-adapters','Generic',NULL,'high_copy','TBD-ADP-C35',320,450,100,'otg','DAC-based Type-C to headphone jack adapter. Works on Samsung, Xiaomi and Realme handsets.'),
 ('USB-C OTG Card Reader (SD + microSD)','otg-adapters','Generic',NULL,'high_copy','TBD-OTG-CR',480,650,70,'otg','Dual-slot OTG card reader for firmware files and customer data transfers straight from the phone.'),
 ('iPhone 12 OLED Display Assembly — OEM','screens','Apple','Apple|iPhone 12','oem','TBD-SCR-IP12-OEM',14500,16500,8,'display','Original-quality soft OLED for iPhone 12 with True Tone support. Tested before dispatch, 15-day dead-pixel warranty.'),
 ('iPhone 11 LCD Display Assembly — High copy','screens','Apple','Apple|iPhone 11','high_copy','TBD-SCR-IP11-HC',5200,6500,15,'display','Incell LCD assembly for iPhone 11 with strong touch response. Best price-performance for walk-in repairs.'),
 ('iPhone 14 OLED Display — OEM','screens','Apple','Apple|iPhone 14','oem','TBD-SCR-IP14-OEM',24500,27500,4,'display','Service-grade OLED for iPhone 14, full brightness and Face ID retained. Handled in anti-static packing.'),
 ('Samsung Galaxy A12 LCD with Frame','screens','Samsung','Samsung|Galaxy A12','high_copy','TBD-SCR-A12-HC',3200,4000,20,'display','Complete LCD plus frame for Galaxy A12. Drop-in fit, no glue heating required.'),
 ('Samsung Galaxy A54 AMOLED with Frame — OEM','screens','Samsung','Samsung|Galaxy A54','oem','TBD-SCR-A54-OEM',13500,15500,6,'display','Genuine AMOLED service pack for Galaxy A54 including frame and adhesive. Colour-calibrated panel.'),
 ('Redmi Note 12 AMOLED Display','screens','Xiaomi','Xiaomi|Redmi Note 12','high_copy','TBD-SCR-RN12-HC',4800,5900,14,'display','AMOLED replacement for Redmi Note 12 with matched brightness curve. Includes free screen protector.'),
 ('Realme C55 LCD Display Assembly','screens','Realme','Realme|Realme C55','copy','TBD-SCR-C55-CP',2650,3200,18,'display','Budget-tier LCD assembly for Realme C55. Fast-moving stock for high-volume counters.'),
 ('iPhone 11 Battery 3110mAh — OEM cell','batteries','Apple','Apple|iPhone 11','oem','TBD-BAT-IP11-OEM',2450,3000,25,'battery','Zero-cycle OEM cell for iPhone 11 with original flex. Health shows 100% after install on most boards.'),
 ('iPhone 13 Battery 3227mAh','batteries','Apple','Apple|iPhone 13','high_copy','TBD-BAT-IP13-HC',3100,3800,16,'battery','High-copy battery for iPhone 13 with stable health reporting. 6-month replacement warranty.'),
 ('Samsung Galaxy A12 Battery 5000mAh','batteries','Samsung','Samsung|Galaxy A12','oem','TBD-BAT-A12-OEM',1250,1600,40,'battery','Service-pack 5000mAh cell for Galaxy A12. Genuine capacity, no swelling complaints.'),
 ('Redmi Note 10 Battery BN59 5000mAh','batteries','Xiaomi','Xiaomi|Redmi Note 10','high_copy','TBD-BAT-RN10-HC',980,1300,45,'battery','BN59 replacement pack for Redmi Note 10 series. Includes adhesive strip.'),
 ('Universal Feature Phone Battery BL-5C 1020mAh','batteries','Generic',NULL,'copy','TBD-BAT-BL5C',350,480,120,'battery','Classic BL-5C cell for Nokia, Symphony and Itel keypad handsets. Carton rates for wholesale.'),
 ('iPhone 12 Charging Port Flex — OEM','charging-ic','Apple','Apple|iPhone 12','oem','TBD-CIC-IP12-OEM',2200,2800,18,'chargingic','Original charging flex for iPhone 12 with mic and antenna line intact. Solder-free swap.'),
 ('Samsung Galaxy A54 Charging Board Type-C','charging-ic','Samsung','Samsung|Galaxy A54','high_copy','TBD-CIC-A54-HC',850,1100,30,'chargingic','Type-C charging sub-board for Galaxy A54 with mic. Fast-charge handshake verified.'),
 ('Redmi Note 12 Charging Flex Board','charging-ic','Xiaomi','Xiaomi|Redmi Note 12','high_copy','TBD-CIC-RN12-HC',620,850,35,'chargingic','Charging port flex for Redmi Note 12. Supports 33W turbo charge, tested on rig.'),
 ('Universal Tristar / U2 Charging IC (10 pcs)','charging-ic','Generic',NULL,'oem','TBD-CIC-U2-10',1450,1900,22,'chargingic','Pack of 10 U2 charging ICs for iPhone board-level repair. BGA balls pre-formed.'),
 ('iPhone 13 Back Glass Panel — Black','back-panels','Apple','Apple|iPhone 13','high_copy','TBD-BP-IP13-BK',1650,2100,20,'backpanel','Laser-cut back glass for iPhone 13 with camera bezel included. Removal machine recommended.'),
 ('Samsung Galaxy A12 Back Cover — Blue','back-panels','Samsung','Samsung|Galaxy A12','copy','TBD-BP-A12-BL',450,650,50,'backpanel','Colour-matched back housing for Galaxy A12. Snap fit, adhesive included.'),
 ('Redmi Note 11 Back Panel Housing','back-panels','Xiaomi','Xiaomi|Redmi Note 11','copy','TBD-BP-RN11',520,720,32,'backpanel','Replacement back housing for Redmi Note 11 with camera glass fitted.'),
 ('iPhone 12 Rear Camera Module','cameras','Apple','Apple|iPhone 12','oem','TBD-CAM-IP12-R',5200,6300,9,'camera','Original rear dual-camera module for iPhone 12. Focus and Night mode fully functional after swap.'),
 ('Samsung Galaxy A54 Front Camera 32MP','cameras','Samsung','Samsung|Galaxy A54','high_copy','TBD-CAM-A54-F',1250,1600,24,'camera','32MP selfie camera flex for Galaxy A54. Clean sensor, no lens haze.'),
 ('Redmi Note 10 Rear Main Camera 48MP','cameras','Xiaomi','Xiaomi|Redmi Note 10','high_copy','TBD-CAM-RN10-R',1150,1500,26,'camera','48MP main camera module for Redmi Note 10. Tested for autofocus and OIS-free stability.')
)
INSERT INTO public.products (seller_id, category_id, device_model_id, title, description, brand, quality_tier, sku, price_bdt, compare_at_price_bdt, stock_qty, min_order_qty, images, status, approved_at)
SELECT s.seller_id, c.id, d.id, v.title, v.descr, v.brand, v.tier, v.sku, v.price, v.compare_at, v.stock, 1,
       ARRAY['/products/'||v.img||'.jpg'], 'active'::public.product_status, now()
FROM v CROSS JOIN s JOIN c ON c.slug = v.cat LEFT JOIN d ON d.k = v.model_key
WHERE NOT EXISTS (SELECT 1 FROM public.products p WHERE p.sku = v.sku);

INSERT INTO public.product_compatibility (product_id, device_model_id)
SELECT p.id, p.device_model_id FROM public.products p
WHERE p.device_model_id IS NOT NULL AND p.sku LIKE 'TBD-%'
AND NOT EXISTS (SELECT 1 FROM public.product_compatibility pc WHERE pc.product_id = p.id AND pc.device_model_id = p.device_model_id);

ALTER TABLE public.suppliers ENABLE TRIGGER prevent_supplier_escalation;
ALTER TABLE public.products ENABLE TRIGGER trg_enforce_product_moderation;
