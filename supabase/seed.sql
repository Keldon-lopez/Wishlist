insert into public.games (id, title, cover_url, steam_app_id, description) values
  ('steam_1091500', 'Cyberpunk 2077', 'https://cdn.akamai.steamstatic.com/steam/apps/1091500/header.jpg', '1091500', 'An open-world, action-adventure RPG set in the megalopolis of Night City.'),
  ('steam_1245620', 'ELDEN RING', 'https://cdn.akamai.steamstatic.com/steam/apps/1245620/header.jpg', '1245620', 'THE NEW FANTASY ACTION RPG. Rise, Tarnished, and be guided by grace.'),
  ('steam_1174180', 'Red Dead Redemption 2', 'https://cdn.akamai.steamstatic.com/steam/apps/1174180/header.jpg', '1174180', 'Winner of over 175 Game of the Year Awards and recipient of over 250 perfect scores.'),
  ('steam_292030', 'The Witcher 3: Wild Hunt', 'https://cdn.akamai.steamstatic.com/steam/apps/292030/header.jpg', '292030', 'The most awarded game of a generation.')
on conflict (id) do nothing;
