
angular.module('moonpetale', [])

/* ── SessionService ─────────────────────────────────────────────────────── */
.service('SessionService', function() {
  const KEY = 'mp_order_history';

  this.load = function() {
    try {
      return JSON.parse(sessionStorage.getItem(KEY)) || [];
    } catch(e) { return []; }
  };

  this.save = function(history) {
    try { sessionStorage.setItem(KEY, JSON.stringify(history)); } catch(e) {}
  };

  this.push = function(order) {
    const history = this.load();
    history.push(order);
    this.save(history);
    return history;
  };
})

/* ── ProductService ─────────────────────────────────────────────────────── */
.service('ProductService', function() {
  this.all = [
    { id:1,  name:'Celestial Solitaire Ring',   category:'rings',     material:'diamond', price:2850, stock:4,  emoji:'💍' },
    { id:2,  name:'Aurora Gold Band',            category:'rings',     material:'gold',    price:890,  stock:12, emoji:'💍' },
    { id:3,  name:'Moonrise Silver Ring',        category:'rings',     material:'silver',  price:320,  stock:8,  emoji:'🪙' },
    { id:4,  name:'Empress Diamond Ring',        category:'rings',     material:'diamond', price:4200, stock:2,  emoji:'💎' },
    { id:5,  name:'Twilight Pearl Necklace',     category:'necklaces', material:'gold',    price:1250, stock:6,  emoji:'📿' },
    { id:6,  name:'Starfall Diamond Pendant',    category:'necklaces', material:'diamond', price:3600, stock:3,  emoji:'✨' },
    { id:7,  name:'Willow Silver Chain',         category:'necklaces', material:'silver',  price:245,  stock:15, emoji:'🌿' },
    { id:8,  name:'Golden Cascade Necklace',     category:'necklaces', material:'gold',    price:1780, stock:5,  emoji:'🌙' },
    { id:9,  name:'Halo Diamond Bracelet',       category:'bracelets', material:'diamond', price:5100, stock:2,  emoji:'💎' },
    { id:10, name:'Sunburst Gold Bangle',        category:'bracelets', material:'gold',    price:720,  stock:9,  emoji:'⭕' },
    { id:11, name:'Lotus Silver Bracelet',       category:'bracelets', material:'silver',  price:195,  stock:20, emoji:'🌸' },
    { id:12, name:'Eternity Diamond Bracelet',   category:'bracelets', material:'diamond', price:7200, stock:1,  emoji:'👑' },
    { id:13, name:'Droplet Diamond Earrings',    category:'earrings',  material:'diamond', price:2100, stock:4,  emoji:'💧' },
    { id:14, name:'Luna Gold Hoops',             category:'earrings',  material:'gold',    price:560,  stock:11, emoji:'🌙' },
    { id:15, name:'Feather Silver Drops',        category:'earrings',  material:'silver',  price:175,  stock:18, emoji:'🪶' },
    { id:16, name:'Rose Constellation Earrings', category:'earrings',  material:'gold',    price:980,  stock:7,  emoji:'🌹' },
  ];
})

/* ── ToastService ───────────────────────────────────────────────────────── */
.service('ToastService', ['$timeout', function($timeout) {
  this.state = { visible: false, message: '' };
  const self = this;
  this.show = function(msg) {
    self.state.message = msg;
    self.state.visible = true;
    $timeout(function(){ self.state.visible = false; }, 2800);
  };
}])

/* ── AppCtrl ────────────────────────────────────────────────────────────── */
.controller('AppCtrl', [
  '$scope', '$filter', 'ProductService', 'SessionService', 'ToastService',
  function($scope, $filter, ProductService, SessionService, ToastService) {

  /* ── state ── */
  $scope.currentPage  = 'dashboard';
  $scope.mobileNavOpen = false;
  $scope.products     = ProductService.all;
  $scope.cart         = {};           // { productId: qty }
  $scope.customer     = { name:'', phone:'', address:'' };
  $scope.activeInvoice = {};
  $scope.orderHistory = SessionService.load();
  $scope.search       = { name:'', category:'', material:'' };
  $scope.toast        = ToastService.state;

  let invoiceCounter = Math.floor(Math.random() * 900) + 100;

  $scope.pageTitles = {
    dashboard: 'Overview',
    catalog:   'Catalogue',
    cart:      'Shopping Cart',
    invoice:   'Invoice',
    history:   'Order History',
  };

  $scope.categories = [
    { key:'rings',     label:'Rings' },
    { key:'necklaces', label:'Necklaces' },
    { key:'bracelets', label:'Bracelets' },
    { key:'earrings',  label:'Earrings' },
  ];

  const now = new Date();
  $scope.todayLabel = now.toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long', year:'numeric' });

  /* ── navigation ── */
  $scope.go = function(page) {
    if (page === 'invoice' && !$scope.activeInvoice.num) return;
    $scope.currentPage = page;
  };

  /* ── catalog helpers ── */
  $scope.filteredProducts = function() {
    const q   = ($scope.search.name || '').toLowerCase();
    const cat = $scope.search.category;
    const mat = $scope.search.material;
    return $scope.products.filter(function(p) {
      return (!q   || p.name.toLowerCase().indexOf(q) > -1)
          && (!cat || p.category === cat)
          && (!mat || p.material === mat);
    });
  };

  $scope.stockClass = function(p) {
    if (p.stock === 0) return 'out';
    if (p.stock <= 3)  return 'low-stock';
    return 'in-stock';
  };

  $scope.stockLabel = function(p) {
    if (p.stock === 0) return 'Out of stock';
    if (p.stock <= 3)  return 'Low stock';
    return 'In stock';
  };

  /* ── cart helpers ── */
  $scope.cartQty = function(id) { return $scope.cart[id] || 0; };

  $scope.cartCount = function() {
    return Object.values($scope.cart).reduce(function(a,b){ return a+b; }, 0);
  };

  $scope.cartLines = function() {
    return Object.entries($scope.cart)
      .filter(function([,qty]){ return qty > 0; })
      .map(function([id, qty]) {
        return { product: $scope.products.find(function(p){ return p.id == id; }), qty: qty };
      })
      .filter(function(l){ return l.product; });
  };

  $scope.cartSubtotal = function() {
    return $scope.cartLines().reduce(function(sum, l){ return sum + l.product.price * l.qty; }, 0);
  };

  /* ── cart actions ── */
  $scope.addToCart = function(p) {
    const inCart = $scope.cart[p.id] || 0;
    if (inCart >= p.stock) { ToastService.show('No more stock available'); return; }
    $scope.cart[p.id] = inCart + 1;
    ToastService.show(p.name + ' added to cart');
  };

  $scope.changeQty = function(p, delta) {
    const cur  = $scope.cart[p.id] || 0;
    const next = cur + delta;
    if (next <= 0) { $scope.removeFromCart(p.id); return; }
    if (next > p.stock) { ToastService.show('Max stock reached'); return; }
    $scope.cart[p.id] = next;
  };

  $scope.removeFromCart = function(id) {
    delete $scope.cart[id];
    ToastService.show('Item removed');
  };

  $scope.clearCart = function() {
    if (!Object.keys($scope.cart).length) return;
    $scope.cart = {};
    ToastService.show('Cart cleared');
  };

  /* ── dashboard helpers ── */
  $scope.inStockCount = function() {
    return $scope.products.filter(function(p){ return p.stock > 0; }).length;
  };

  $scope.lowStockItems = function() {
    return $scope.products.filter(function(p){ return p.stock > 0 && p.stock <= 4; })
                          .sort(function(a,b){ return a.stock - b.stock; });
  };

  $scope.categoryCount = function(key) {
    return $scope.products.filter(function(p){ return p.category === key; }).length;
  };

  $scope.categoryPct = function(key) {
    const counts = $scope.categories.map(function(c){ return $scope.categoryCount(c.key); });
    const max = Math.max.apply(null, counts);
    return max > 0 ? ($scope.categoryCount(key) / max) * 100 : 0;
  };

  /* ── session / history ── */
  $scope.sessionTotal = function() {
    return $scope.orderHistory.reduce(function(sum, o){ return sum + o.total; }, 0);
  };

  /* ── invoice ── */
  $scope.generateInvoice = function() {
    if (!$scope.customer.name)            { ToastService.show('Please enter customer name'); return; }
    if (!$scope.cartLines().length)       { ToastService.show('Cart is empty'); return; }

    const lines    = $scope.cartLines();
    const subtotal = $scope.cartSubtotal();
    const tax      = subtotal * 0.08;
    const total    = subtotal + tax;
    const num      = '#MP-' + String(++invoiceCounter).padStart(6, '0');
    const dateStr  = new Date().toLocaleDateString('en-GB', { day:'2-digit', month:'long', year:'numeric' });

    // Snapshot items (so history is immutable even after stock changes)
    const items = lines.map(function(l) {
      return { id: l.product.id, name: l.product.name, category: l.product.category,
               material: l.product.material, emoji: l.product.emoji,
               price: l.product.price, qty: l.qty };
    });

    // Build invoice
    $scope.activeInvoice = {
      num: num, dateStr: dateStr,
      customer: angular.copy($scope.customer),
      items: items, subtotal: subtotal, tax: tax, total: total,
      createdAt: Date.now()
    };

    // Deduct stock
    items.forEach(function(item) {
      const p = $scope.products.find(function(x){ return x.id === item.id; });
      if (p) p.stock = Math.max(0, p.stock - item.qty);
    });

    // Persist to sessionStorage
    $scope.orderHistory = SessionService.push(angular.copy($scope.activeInvoice));

    // Reset cart & form
    $scope.cart     = {};
    $scope.customer = { name:'', phone:'', address:'' };

    $scope.currentPage = 'invoice';
    ToastService.show('Invoice generated & saved to history');
  };

  $scope.resetInvoice = function() {
    $scope.activeInvoice = {};
    $scope.currentPage   = 'catalog';
  };

  $scope.printInvoice = function() { window.print(); };

}]);
