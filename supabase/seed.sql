-- Starter content seeded Dec 15, 2026. Only facts already confirmed; no invented times/rates.
insert into public.site_settings (id) values (true) on conflict (id) do nothing;

insert into public.events (name, description, location, dress_code, sort_order) values
  ('Wedding Ceremony', 'Garden venue at Barceló Puerto Vallarta. Ceremony time to be announced.', 'Barceló Puerto Vallarta, Puerto Vallarta, Mexico', 'Black tie, in black', 1),
  ('Reception', 'Reception to follow the ceremony. Details to be announced.', 'Barceló Puerto Vallarta, Puerto Vallarta, Mexico', 'Black tie, in black', 2)
on conflict do nothing;

insert into public.cash_funds (slug, name, description, sort_order) values
  ('flight-fund', 'Flight Fund', 'Help us get to Puerto Vallarta and back.', 1),
  ('honeymoon-fund', 'Honeymoon Fund', 'Toward our honeymoon backpacking Europe right after the wedding.', 2),
  ('newlywed-fund', 'Newlywed Fund', 'Toward starting our life together.', 3),
  ('experiences-excursions', 'Experiences & Excursions', 'Toward adventures during the trip.', 4)
on conflict (slug) do nothing;

insert into public.faqs (question, answer, category, sort_order) values
  ('When and where is the wedding?', 'Thursday, December 2, 2027 at Barceló Puerto Vallarta in Puerto Vallarta, Mexico. The ceremony will be in the garden venue.', 'Wedding', 1),
  ('How do I book my room?', 'Rooms are booked through our travel agent, Sarah Lankford with Cruise Planners, via Funjet. The booking link will be posted on the Travel & Stay page once it is ready.', 'Travel', 2),
  ('How much is the deposit to book?', 'Funjet requires a $50 per person deposit. Final payment is due October 17, 2027.', 'Travel', 3),
  ('Can I stay fewer than four nights?', 'Yes. Shorter stays, including two-night stays, can be booked individually through Sarah.', 'Travel', 4),
  ('Do I need a passport?', 'Yes, a valid passport book is required to travel to Mexico. If you do not have one, apply as early as possible.', 'Travel', 5),
  ('What should I wear?', 'Black tie, in black. Please wear mostly black; palette colors like emerald, navy, burgundy, and mahogany are accents only — a small touch such as jewelry, a clutch, or a pocket square.', 'Attire', 6),
  ('Can I bring a plus-one?', 'Plus-ones are by invitation only. If your invitation includes a guest, they will appear when you RSVP.', 'RSVP', 7),
  ('Who do I contact with questions?', 'Email us at mccameyxwedding@gmail.com, or reach our travel agent Sarah Lankford for booking questions.', 'General', 8)
on conflict do nothing;
