-- The rose pictures were replaced with images made for this project, so they carry no credit.
update products
set photo_author = null, photo_licence = null, photo_licence_url = null, photo_source_url = null
where slug in ('velvet-red-roses', 'scarlet-garden-roses', 'lilac-pink-cabbage-roses',
               'coral-blush-roses', 'ivory-roses', 'butter-yellow-roses');
