INSERT INTO salon_service (uid, name, price, image_url, sort_order) VALUES
  ('nail-care', 'Nail Care', '899', 'https://images.unsplash.com/photo-1632345031435-8727f6897d53?w=800&auto=format&fit=crop&q=80', 3),
  ('makeup-service', 'Makeup', '1499', 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&auto=format&fit=crop&q=80', 4),
  ('facial', 'Facial', '999', 'https://thumbs.dreamstime.com/b/beautiful-woman-getting-facial-mask-treatment-beauty-salon-187102678.jpg', 5),
  ('beard-shave-trim', 'Beard Shave/Trim', '399', 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80', 6)
ON CONFLICT (uid) DO NOTHING;
