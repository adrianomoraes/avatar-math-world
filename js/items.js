/* Catálogo de itens virtuais (Shopping) */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';

  var CATS = [
    { id: 'hairStyle', name: 'Cabelo', icon: '💇', slot: 'hairStyle' },
    { id: 'hairColor', name: 'Cor', icon: '🎨', slot: 'hairColor' },
    { id: 'top', name: 'Blusas', icon: '👚', slot: 'top' },
    { id: 'bottom', name: 'Calças', icon: '👖', slot: 'bottom' },
    { id: 'shoes', name: 'Sapatos', icon: '👟', slot: 'shoes' },
    { id: 'acc', name: 'Acessórios', icon: '🎀', slot: 'acc', optional: true },
    { id: 'bag', name: 'Mochilas', icon: '🎒', slot: 'bag', optional: true },
    { id: 'pet', name: 'Pets', icon: '🐾', slot: 'pet', optional: true },
    { id: 'room', name: 'Quarto', icon: '🛏️', slot: null }
  ];

  var LIST = [
    // Cabelo
    { id: 'hair_short', cat: 'hairStyle', name: 'Curtinho', price: 0, style: 'short' },
    { id: 'hair_pony', cat: 'hairStyle', name: 'Rabo de cavalo', price: 0, style: 'pony' },
    { id: 'hair_long', cat: 'hairStyle', name: 'Longo', price: 0, style: 'long' },
    { id: 'hair_bun', cat: 'hairStyle', name: 'Coque', price: 0, style: 'bun' },
    { id: 'hair_braids', cat: 'hairStyle', name: 'Tranças', price: 40, style: 'braids' },
    { id: 'hair_afro', cat: 'hairStyle', name: 'Black power', price: 50, style: 'afro' },
    { id: 'hair_pigtails', cat: 'hairStyle', name: 'Maria-chiquinha', price: 40, style: 'pigtails' },
    // Cores de cabelo
    { id: 'hc_black', cat: 'hairColor', name: 'Preto', price: 0, color: '#2b1d14' },
    { id: 'hc_brown', cat: 'hairColor', name: 'Castanho', price: 0, color: '#6b3e1f' },
    { id: 'hc_blonde', cat: 'hairColor', name: 'Loiro', price: 0, color: '#f2c84b' },
    { id: 'hc_red', cat: 'hairColor', name: 'Ruivo', price: 0, color: '#c8502a' },
    { id: 'hc_pink', cat: 'hairColor', name: 'Rosa', price: 40, color: '#ff6fb5' },
    { id: 'hc_blue', cat: 'hairColor', name: 'Azul', price: 40, color: '#4aa8ff' },
    { id: 'hc_purple', cat: 'hairColor', name: 'Roxo', price: 40, color: '#9b5cff' },
    { id: 'hc_mint', cat: 'hairColor', name: 'Menta', price: 40, color: '#3fd6a6' },
    { id: 'hc_rainbow', cat: 'hairColor', name: 'Arco-íris', price: 80, color: '#ff6fb5', gradient: ['#ff5f6d', '#ffc371', '#7cf29a', '#4aa8ff', '#b06bff'] },
    // Blusas
    { id: 'top_tee_blue', cat: 'top', name: 'Camiseta azul', price: 0, color: '#4aa8ff' },
    { id: 'top_tee_yellow', cat: 'top', name: 'Camiseta amarela', price: 0, color: '#ffd84a' },
    { id: 'top_tee_pink', cat: 'top', name: 'Camiseta rosa', price: 30, color: '#ff7eb6' },
    { id: 'top_striped', cat: 'top', name: 'Listrada', price: 30, pattern: 'stripes', colors: ['#ffffff', '#ff5a5a'] },
    { id: 'top_hearts', cat: 'top', name: 'Corações', price: 40, pattern: 'hearts', colors: ['#ffd1e6', '#ff3d7f'] },
    { id: 'top_galaxy', cat: 'top', name: 'Jaqueta galáxia', price: 50, pattern: 'galaxy', colors: ['#3b2a7a', '#ffe66d'], jacket: true },
    { id: 'top_unicorn', cat: 'top', name: 'Moletom unicórnio', price: 70, pattern: 'stars', colors: ['#f3d4ff', '#ff8fd8'], emblem: '🦄' },
    { id: 'top_dress_floral', cat: 'top', name: 'Vestido florido', price: 60, pattern: 'flowers', colors: ['#9ff0d0', '#ff7aa8', '#fff36b'], dress: true },
    { id: 'top_dress_party', cat: 'top', name: 'Vestido de festa', price: 90, pattern: 'stars', colors: ['#ff6fb5', '#ffffff'], dress: true },
    // Calças / saias
    { id: 'bot_jeans', cat: 'bottom', name: 'Jeans', price: 0, color: '#3b6fb6' },
    { id: 'bot_skirt_pink', cat: 'bottom', name: 'Saia rosa', price: 30, color: '#ff8fc7', kind: 'skirt' },
    { id: 'bot_shorts', cat: 'bottom', name: 'Shorts amarelo', price: 30, color: '#ffcf3f', kind: 'shorts' },
    { id: 'bot_legging', cat: 'bottom', name: 'Legging estrelada', price: 50, pattern: 'stars', colors: ['#5a3fd6', '#ffe66d'] },
    { id: 'bot_tutu', cat: 'bottom', name: 'Saia de tule', price: 60, color: '#c9a7ff', kind: 'skirt', tutu: true },
    // Sapatos
    { id: 'shoe_white', cat: 'shoes', name: 'Tênis branco', price: 0, color: '#ffffff' },
    { id: 'shoe_neon', cat: 'shoes', name: 'Tênis neon', price: 40, color: '#39e87f' },
    { id: 'shoe_pink', cat: 'shoes', name: 'Sapatilha rosa', price: 40, color: '#ff5fa2' },
    { id: 'shoe_orange', cat: 'shoes', name: 'Tênis laranja', price: 40, color: '#ff9f1c' },
    { id: 'shoe_boots', cat: 'shoes', name: 'Botas', price: 50, color: '#8a4b2a', kind: 'boots' },
    // Acessórios
    { id: 'acc_bow', cat: 'acc', name: 'Laço', price: 30 },
    { id: 'acc_cap', cat: 'acc', name: 'Boné', price: 50 },
    { id: 'acc_catears', cat: 'acc', name: 'Tiara de gatinho', price: 60 },
    { id: 'acc_glasses', cat: 'acc', name: 'Óculos de coração', price: 60 },
    { id: 'acc_headphones', cat: 'acc', name: 'Fone de ouvido', price: 70 },
    { id: 'acc_crown', cat: 'acc', name: 'Coroa', price: 120 },
    // Mochilas
    { id: 'bag_panda', cat: 'bag', name: 'Mochila panda', price: 80, color: '#ffffff' },
    { id: 'bag_rocket', cat: 'bag', name: 'Mochila foguete', price: 90, color: '#d9e3f0' },
    { id: 'bag_heart', cat: 'bag', name: 'Mochila coração', price: 60, color: '#ff6fa5' },
    // Pets
    { id: 'pet_hamster', cat: 'pet', name: 'Hamster', price: 100, emoji: '🐹' },
    { id: 'pet_bunny', cat: 'pet', name: 'Coelhinho', price: 130, emoji: '🐰' },
    { id: 'pet_cat', cat: 'pet', name: 'Gatinho', price: 150, emoji: '🐱' },
    { id: 'pet_dog', cat: 'pet', name: 'Cachorrinho', price: 150, emoji: '🐶' },
    { id: 'pet_unicorn', cat: 'pet', name: 'Unicórnio', price: 150, emoji: '🦄' },
    // Quarto
    { id: 'room_plant', cat: 'room', name: 'Plantinha', price: 30, emoji: '🪴', pos: { left: 86, bottom: 16, size: 3.2 } },
    { id: 'room_frame', cat: 'room', name: 'Quadro', price: 30, emoji: '🖼️', pos: { left: 22, bottom: 62, size: 3 } },
    { id: 'room_balloons', cat: 'room', name: 'Balões', price: 30, emoji: '🎈', pos: { left: 4, bottom: 52, size: 3 } },
    { id: 'room_teddy', cat: 'room', name: 'Ursinho', price: 40, emoji: '🧸', pos: { left: 30, bottom: 15, size: 2.8 } },
    { id: 'room_books', cat: 'room', name: 'Livros', price: 40, emoji: '📚', pos: { left: 52, bottom: 58, size: 2.6 } },
    { id: 'room_lamp', cat: 'room', name: 'Luminária estrela', price: 50, emoji: '🌟', pos: { left: 80, bottom: 72, size: 2.8 } },
    { id: 'room_rug', cat: 'room', name: 'Tapete arco-íris', price: 60, emoji: '🌈', pos: { left: 40, bottom: 2, size: 4.2 } },
    { id: 'room_bed', cat: 'room', name: 'Cama de princesa', price: 100, emoji: '🛏️', pos: { left: 6, bottom: 14, size: 5.5 } },
    { id: 'room_fish', cat: 'room', name: 'Aquário', price: 120, emoji: '🐠', pos: { left: 68, bottom: 44, size: 3 } },
    { id: 'room_piano', cat: 'room', name: 'Piano', price: 150, emoji: '🎹', pos: { left: 62, bottom: 15, size: 4 } }
  ];

  var byId = {};
  LIST.forEach(function (it) { byId[it.id] = it; });

  function owned(id) {
    var it = byId[id];
    if (!it) return false;
    if (it.price === 0) return true;
    return A.state.player.ownedVirtualItems.indexOf(id) >= 0;
  }

  A.Items = {
    CATS: CATS, LIST: LIST, byId: byId,
    owned: owned,
    inCat: function (cat) { return LIST.filter(function (i) { return i.cat === cat; }); },
    catById: function (id) { return CATS.filter(function (c) { return c.id === id; })[0]; }
  };
})(window.AMW);
