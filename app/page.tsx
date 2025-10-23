'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, ShoppingCart, Menu, X, User, Pill, TestTube, 
  Stethoscope, Home as HomeIcon, Heart, Phone, MapPin,
  ChevronRight, Star, Percent, Package, Clock, Shield,
  Upload, Check, Plus, Minus, Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Toaster } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';

interface Medicine {
  id: string;
  name: string;
  description: string;
  category: string;
  manufacturer: string;
  requires_prescription: boolean;
  image_url: string;
  salt_composition: string;
  usage_instructions: string;
  side_effects: string;
  variants: any[];
  alternatives?: {
    generic: any[];
    branded: any[];
  };
}

interface CartItem {
  id: string;
  medicine_name: string;
  medicine_image: string;
  variant_name: string;
  price: number;
  mrp: number;
  quantity: number;
  total_price: number;
  requires_prescription: boolean;
}

export default function OneMediApp() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [userId, setUserId] = useState<string>('guest-user-123');
  const [loading, setLoading] = useState(true);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    loadCart();
  }, [userId]);

  useEffect(() => {
    loadMedicines();
  }, [selectedCategory, searchQuery]);

  const loadInitialData = async () => {
    try {
      const [categoriesRes] = await Promise.all([
        fetch('/api/categories')
      ]);
      
      const categoriesData = await categoriesRes.json();
      setCategories(categoriesData.categories || []);
    } catch (error) {
      console.error('Error loading initial data:', error);
    }
  };

  const loadMedicines = async () => {
    try {
      setLoading(true);
      let url = '/api/medicines';
      const params = new URLSearchParams();
      
      if (selectedCategory && selectedCategory !== 'all') {
        params.append('category', selectedCategory);
      }
      if (searchQuery) {
        params.append('search', searchQuery);
      }
      
      if (params.toString()) {
        url += '?' + params.toString();
      }
      
      const response = await fetch(url);
      const data = await response.json();
      setMedicines(data.medicines || []);
    } catch (error) {
      console.error('Error loading medicines:', error);
      toast({
        title: "Error",
        description: "Failed to load medicines",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadCart = async () => {
    try {
      const response = await fetch('/api/cart?userId=' + userId);
      const data = await response.json();
      setCart(data.cart || []);
      setCartTotal(data.total || 0);
    } catch (error) {
      console.error('Error loading cart:', error);
    }
  };

  const addToCart = async (variantId: string, quantity: number = 1) => {
    try {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          variantId,
          quantity
        })
      });

      if (response.ok) {
        loadCart();
        toast({
          title: "Added to cart",
          description: "Item has been added to your cart"
        });
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      toast({
        title: "Error",
        description: "Failed to add item to cart",
        variant: "destructive"
      });
    }
  };

  const updateCartQuantity = async (cartId: string, quantity: number) => {
    try {
      const response = await fetch('/api/cart/' + cartId, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity })
      });

      if (response.ok) {
        loadCart();
      }
    } catch (error) {
      console.error('Error updating cart:', error);
    }
  };

  const removeFromCart = async (cartId: string) => {
    try {
      const response = await fetch('/api/cart/' + cartId, {
        method: 'DELETE'
      });

      if (response.ok) {
        loadCart();
        toast({
          title: "Removed from cart",
          description: "Item has been removed from your cart"
        });
      }
    } catch (error) {
      console.error('Error removing from cart:', error);
    }
  };

  const viewMedicineDetails = async (medicineId: string) => {
    try {
      const response = await fetch('/api/medicines/' + medicineId);
      const data = await response.json();
      setSelectedMedicine(data.medicine);
      if (data.medicine.variants && data.medicine.variants.length > 0) {
        setSelectedVariant(data.medicine.variants[0]);
      }
    } catch (error) {
      console.error('Error loading medicine details:', error);
    }
  };

  const placeOrder = async () => {
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          deliveryAddress: 'Sample Address, City - 123456',
          paymentMethod: 'mock'
        })
      });

      if (response.ok) {
        const data = await response.json();
        setShowCart(false);
        loadCart();
        toast({
          title: "Order placed successfully!",
          description: "Order ID: " + data.order.id.substring(0, 8) + "... Payment: ₹" + cartTotal.toFixed(2),
        });
      }
    } catch (error) {
      console.error('Error placing order:', error);
      toast({
        title: "Error",
        description: "Failed to place order",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-blue-50">
      {/* Header */}
      <motion.header 
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg border-b border-teal-100 shadow-sm"
      >
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Logo */}
            <motion.div 
              className="flex items-center gap-2 cursor-pointer"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <div className="bg-gradient-to-br from-teal-500 to-blue-600 p-2 rounded-xl">
                <Pill className="text-white" size={24} />
              </div>
              <div className="hidden md:block">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
                  ONE MEDI
                </h1>
                <p className="text-xs text-gray-500">One Stop for Medical Needs</p>
              </div>
            </motion.div>

            {/* Search Bar */}
            <div className="flex-1 max-w-2xl hidden md:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <Input
                  placeholder="Search medicines, tests, doctors..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-6 rounded-full border-2 border-gray-200 focus:border-teal-500 transition-all"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="relative">
                <User size={20} />
              </Button>
              
              <Button 
                variant="ghost" 
                size="icon" 
                className="relative"
                onClick={() => setShowCart(true)}
              >
                <ShoppingCart size={20} />
                {cart.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {cart.length}
                  </span>
                )}
              </Button>

              <Button 
                variant="ghost" 
                size="icon" 
                className="md:hidden"
                onClick={() => setShowMobileMenu(!showMobileMenu)}
              >
                {showMobileMenu ? <X size={20} /> : <Menu size={20} />}
              </Button>
            </div>
          </div>

          {/* Mobile Search */}
          <div className="mt-3 md:hidden">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <Input
                placeholder="Search medicines..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 rounded-full border-2 border-gray-200 focus:border-teal-500"
              />
            </div>
          </div>
        </div>
      </motion.header>

      {/* Services Banner */}
      <div className="bg-gradient-to-r from-teal-600 via-blue-600 to-purple-600 py-4">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-6 overflow-x-auto scrollbar-hide">
            {[
              { icon: Pill, label: 'Medicines', active: true },
              { icon: TestTube, label: 'Lab Tests' },
              { icon: Stethoscope, label: 'Doctors' },
              { icon: HomeIcon, label: 'Home Care' },
              { icon: Heart, label: 'Health Plans' },
            ].map((service, idx) => (
              <motion.div
                key={idx}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className={cn(
                  "flex flex-col items-center gap-1 cursor-pointer min-w-fit",
                  service.active ? "opacity-100" : "opacity-70"
                )}
              >
                <div className={cn(
                  "p-3 rounded-xl",
                  service.active ? "bg-white" : "bg-white/20"
                )}>
                  <service.icon 
                    size={24} 
                    className={service.active ? 'text-teal-600' : 'text-white'} 
                  />
                </div>
                <span className="text-xs text-white font-medium">{service.label}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="bg-white border-b border-gray-200">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3 overflow-x-auto scrollbar-hide">
            <Button
              variant={selectedCategory === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory('all')}
              className="rounded-full whitespace-nowrap"
            >
              All Medicines
            </Button>
            {categories.map((cat) => (
              <Button
                key={cat.category}
                variant={selectedCategory === cat.category ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(cat.category)}
                className="rounded-full whitespace-nowrap"
              >
                {cat.category} ({cat.count})
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 pb-24 md:pb-8">
        {/* Offer Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-6 text-white"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-2">Special Offer!</h2>
              <p className="text-white/90">Get up to 25% off on all medicines</p>
            </div>
            <Percent size={48} className="opacity-80" />
          </div>
        </motion.div>

        {/* Medicines Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="bg-gray-200 h-40 rounded-lg mb-4"></div>
                  <div className="bg-gray-200 h-4 rounded mb-2"></div>
                  <div className="bg-gray-200 h-3 rounded w-2/3"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <motion.div 
            className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6"
            layout
          >
            {medicines.map((medicine, idx) => (
              <motion.div
                key={medicine.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ y: -5 }}
              >
                <Card className="h-full cursor-pointer hover:shadow-xl transition-all border-2 hover:border-teal-300">
                  <CardContent className="p-4" onClick={() => viewMedicineDetails(medicine.id)}>
                    <div className="relative mb-4">
                      <img
                        src={medicine.image_url}
                        alt={medicine.name}
                        className="w-full h-40 object-cover rounded-lg"
                      />
                      {medicine.requires_prescription && (
                        <Badge className="absolute top-2 right-2 bg-red-500">
                          Rx
                        </Badge>
                      )}
                      {medicine.variants && medicine.variants[0]?.discount_percent > 0 && (
                        <Badge className="absolute top-2 left-2 bg-orange-500">
                          {medicine.variants[0].discount_percent}% OFF
                        </Badge>
                      )}
                    </div>
                    
                    <h3 className="font-semibold text-lg mb-1 line-clamp-1">{medicine.name}</h3>
                    <p className="text-sm text-gray-500 mb-2 line-clamp-1">{medicine.manufacturer}</p>
                    
                    {medicine.variants && medicine.variants[0] && (
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-xl font-bold text-teal-600">
                          ₹{medicine.variants[0].price}
                        </span>
                        {medicine.variants[0].mrp > medicine.variants[0].price && (
                          <span className="text-sm text-gray-400 line-through">
                            ₹{medicine.variants[0].mrp}
                          </span>
                        )}
                      </div>
                    )}

                    <Button 
                      className="w-full rounded-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (medicine.variants && medicine.variants[0]) {
                          addToCart(medicine.variants[0].id);
                        }
                      }}
                    >
                      <ShoppingCart size={16} className="mr-2" />
                      Add to Cart
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        )}

        {!loading && medicines.length === 0 && (
          <div className="text-center py-12">
            <Package size={64} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">No medicines found</p>
          </div>
        )}
      </main>

      {/* Medicine Details Dialog */}
      <Dialog open={!!selectedMedicine} onOpenChange={() => setSelectedMedicine(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedMedicine && (
            <div>
              <DialogHeader>
                <DialogTitle className="text-2xl">{selectedMedicine.name}</DialogTitle>
                <DialogDescription>{selectedMedicine.manufacturer}</DialogDescription>
              </DialogHeader>

              <div className="mt-6 space-y-6">
                <div className="flex flex-col md:flex-row gap-6">
                  <img
                    src={selectedMedicine.image_url}
                    alt={selectedMedicine.name}
                    className="w-full md:w-64 h-64 object-cover rounded-lg"
                  />
                  
                  <div className="flex-1">
                    <div className="mb-4">
                      <h3 className="font-semibold mb-2">Select Pack Size</h3>
                      <div className="space-y-2">
                        {selectedMedicine.variants?.map((variant: any) => (
                          <div
                            key={variant.id}
                            className={cn(
                              "p-3 border-2 rounded-lg cursor-pointer transition-all",
                              selectedVariant?.id === variant.id
                                ? "border-teal-500 bg-teal-50"
                                : "border-gray-200 hover:border-teal-300"
                            )}
                            onClick={() => setSelectedVariant(variant)}
                          >
                            <div className="flex justify-between items-center">
                              <div>
                                <p className="font-medium">{variant.variant_name}</p>
                                <p className="text-sm text-gray-500">{variant.pack_size} {variant.unit}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-xl font-bold text-teal-600">₹{variant.price}</p>
                                {variant.mrp > variant.price && (
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm text-gray-400 line-through">₹{variant.mrp}</span>
                                    <Badge className="bg-orange-500">{variant.discount_percent}% OFF</Badge>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {selectedMedicine.requires_prescription && (
                      <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <Shield size={20} className="text-red-500" />
                        <span className="text-sm text-red-600">Prescription required for this medicine</span>
                      </div>
                    )}

                    <Button 
                      className="w-full mt-4 py-6 text-lg rounded-full"
                      onClick={() => {
                        if (selectedVariant) {
                          addToCart(selectedVariant.id);
                          setSelectedMedicine(null);
                        }
                      }}
                      disabled={!selectedVariant}
                    >
                      <ShoppingCart className="mr-2" />
                      Add to Cart - ₹{selectedVariant?.price || 0}
                    </Button>
                  </div>
                </div>

                <Separator />

                <div>
                  <h3 className="font-semibold text-lg mb-3">Product Information</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium text-sm text-gray-500 mb-1">Salt Composition</h4>
                      <p className="text-sm">{selectedMedicine.salt_composition}</p>
                    </div>
                    <div>
                      <h4 className="font-medium text-sm text-gray-500 mb-1">Category</h4>
                      <p className="text-sm">{selectedMedicine.category}</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Usage Instructions</h4>
                  <p className="text-sm text-gray-600">{selectedMedicine.usage_instructions}</p>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Side Effects</h4>
                  <p className="text-sm text-gray-600">{selectedMedicine.side_effects}</p>
                </div>

                {/* Alternatives Section */}
                {(selectedMedicine.alternatives?.generic?.length > 0 || 
                  selectedMedicine.alternatives?.branded?.length > 0) && (
                  <div>
                    <Separator className="mb-4" />
                    <h3 className="font-semibold text-lg mb-4">Available Alternatives</h3>
                    
                    <Tabs defaultValue="generic" className="w-full">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="generic">
                          Generic Alternatives ({selectedMedicine.alternatives?.generic?.length || 0})
                        </TabsTrigger>
                        <TabsTrigger value="branded">
                          Branded Alternatives ({selectedMedicine.alternatives?.branded?.length || 0})
                        </TabsTrigger>
                      </TabsList>
                      
                      <TabsContent value="generic" className="space-y-3">
                        {selectedMedicine.alternatives?.generic?.map((alt: any) => (
                          <Card key={alt.id} className="p-4">
                            <div className="flex justify-between items-center">
                              <div>
                                <h4 className="font-semibold">{alt.name}</h4>
                                <p className="text-sm text-gray-500">{alt.manufacturer}</p>
                              </div>
                              <div className="text-right">
                                {alt.variants && alt.variants[0] && (
                                  <>
                                    <p className="text-lg font-bold text-green-600">
                                      ₹{alt.variants[0].price}
                                    </p>
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      onClick={() => viewMedicineDetails(alt.id)}
                                    >
                                      View Details
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          </Card>
                        ))}
                      </TabsContent>
                      
                      <TabsContent value="branded" className="space-y-3">
                        {selectedMedicine.alternatives?.branded?.map((alt: any) => (
                          <Card key={alt.id} className="p-4">
                            <div className="flex justify-between items-center">
                              <div>
                                <h4 className="font-semibold">{alt.name}</h4>
                                <p className="text-sm text-gray-500">{alt.manufacturer}</p>
                              </div>
                              <div className="text-right">
                                {alt.variants && alt.variants[0] && (
                                  <>
                                    <p className="text-lg font-bold text-blue-600">
                                      ₹{alt.variants[0].price}
                                    </p>
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      onClick={() => viewMedicineDetails(alt.id)}
                                    >
                                      View Details
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          </Card>
                        ))}
                      </TabsContent>
                    </Tabs>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Cart Sidebar */}
      <Dialog open={showCart} onOpenChange={setShowCart}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Your Cart</DialogTitle>
            <DialogDescription>
              {cart.length} {cart.length === 1 ? 'item' : 'items'} in your cart
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            {cart.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingCart size={64} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">Your cart is empty</p>
                <Button className="mt-4" onClick={() => setShowCart(false)}>
                  Continue Shopping
                </Button>
              </div>
            ) : (
              <>
                {cart.map((item) => (
                  <Card key={item.id}>
                    <CardContent className="p-4">
                      <div className="flex gap-4">
                        <img
                          src={item.medicine_image}
                          alt={item.medicine_name}
                          className="w-20 h-20 object-cover rounded-lg"
                        />
                        <div className="flex-1">
                          <h4 className="font-semibold">{item.medicine_name}</h4>
                          <p className="text-sm text-gray-500">{item.variant_name}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="font-bold text-teal-600">₹{item.price}</span>
                            {item.mrp > item.price && (
                              <span className="text-sm text-gray-400 line-through">₹{item.mrp}</span>
                            )}
                          </div>
                          
                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center gap-2">
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8"
                                onClick={() => {
                                  if (item.quantity > 1) {
                                    updateCartQuantity(item.id, item.quantity - 1);
                                  }
                                }}
                              >
                                <Minus size={16} />
                              </Button>
                              <span className="w-8 text-center font-medium">{item.quantity}</span>
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8"
                                onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                              >
                                <Plus size={16} />
                              </Button>
                            </div>
                            
                            <Button
                              size="icon"
                              variant="ghost"
                              className="text-red-500 hover:text-red-600 hover:bg-red-50"
                              onClick={() => removeFromCart(item.id)}
                            >
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal</span>
                    <span>₹{cartTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Delivery</span>
                    <span className="text-green-600">FREE</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span className="text-teal-600">₹{cartTotal.toFixed(2)}</span>
                  </div>
                </div>

                <Button 
                  className="w-full py-6 text-lg rounded-full"
                  onClick={placeOrder}
                >
                  <Check className="mr-2" />
                  Place Order (Mock Payment)
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-3 z-40">
        <div className="flex justify-around items-center">
          <Button variant="ghost" size="sm" className="flex-col h-auto py-2">
            <HomeIcon size={20} />
            <span className="text-xs mt-1">Home</span>
          </Button>
          <Button variant="ghost" size="sm" className="flex-col h-auto py-2">
            <TestTube size={20} />
            <span className="text-xs mt-1">Tests</span>
          </Button>
          <Button variant="ghost" size="sm" className="flex-col h-auto py-2" onClick={() => setShowCart(true)}>
            <div className="relative">
              <ShoppingCart size={20} />
              {cart.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                  {cart.length}
                </span>
              )}
            </div>
            <span className="text-xs mt-1">Cart</span>
          </Button>
          <Button variant="ghost" size="sm" className="flex-col h-auto py-2">
            <User size={20} />
            <span className="text-xs mt-1">Profile</span>
          </Button>
        </div>
      </div>

      <Toaster />
    </div>
  );
}

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [userId, setUserId] = useState<string>('guest-user-123');
  const [loading, setLoading] = useState(true);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    loadCart();
  }, [userId]);

  useEffect(() => {
    loadMedicines();
  }, [selectedCategory, searchQuery]);

  const loadInitialData = async () => {
    try {
      const [categoriesRes] = await Promise.all([
        fetch('/api/categories')
      ]);
      
      const categoriesData = await categoriesRes.json();
      setCategories(categoriesData.categories || []);
    } catch (error) {
      console.error('Error loading initial data:', error);
    }
  };

  const loadMedicines = async () => {
    try {
      setLoading(true);
      let url = '/api/medicines';
      const params = new URLSearchParams();
      
      if (selectedCategory && selectedCategory !== 'all') {
        params.append('category', selectedCategory);
      }
      if (searchQuery) {
        params.append('search', searchQuery);
      }
      
      if (params.toString()) {
        url += '?' + params.toString();
      }
      
      const response = await fetch(url);
      const data = await response.json();
      setMedicines(data.medicines || []);
    } catch (error) {
      console.error('Error loading medicines:', error);
      toast({
        title: "Error",
        description: "Failed to load medicines",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadCart = async () => {
    try {
      const response = await fetch(`/api/cart?userId=${userId}`);
      const data = await response.json();
      setCart(data.cart || []);
      setCartTotal(data.total || 0);
    } catch (error) {
      console.error('Error loading cart:', error);
    }
  };

  const addToCart = async (variantId: string, quantity: number = 1) => {
    try {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          variantId,
          quantity
        })
      });

      if (response.ok) {
        loadCart();
        toast({
          title: "Added to cart",
          description: "Item has been added to your cart"
        });
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      toast({
        title: "Error",
        description: "Failed to add item to cart",
        variant: "destructive"
      });
    }
  };

  const updateCartQuantity = async (cartId: string, quantity: number) => {
    try {
      const response = await fetch(`/api/cart/${cartId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity })
      });

      if (response.ok) {
        loadCart();
      }
    } catch (error) {
      console.error('Error updating cart:', error);
    }
  };

  const removeFromCart = async (cartId: string) => {
    try {
      const response = await fetch(`/api/cart/${cartId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        loadCart();
        toast({
          title: "Removed from cart",
          description: "Item has been removed from your cart"
        });
      }
    } catch (error) {
      console.error('Error removing from cart:', error);
    }
  };

  const viewMedicineDetails = async (medicineId: string) => {
    try {
      const response = await fetch(`/api/medicines/${medicineId}`);
      const data = await response.json();
      setSelectedMedicine(data.medicine);
      if (data.medicine.variants && data.medicine.variants.length > 0) {
        setSelectedVariant(data.medicine.variants[0]);
      }
    } catch (error) {
      console.error('Error loading medicine details:', error);
    }
  };

  const placeOrder = async () => {
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          deliveryAddress: 'Sample Address, City - 123456',
          paymentMethod: 'mock'
        })
      });

      if (response.ok) {
        const data = await response.json();
        setShowCart(false);
        loadCart();
        toast({
          title: "Order placed successfully!",
          description: `Order ID: ${data.order.id.substring(0, 8)}... Payment: ₹${cartTotal.toFixed(2)}",
        });
      }
    } catch (error) {
      console.error('Error placing order:', error);
      toast({
        title: "Error",
        description: "Failed to place order",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-blue-50">
      {/* Header */}
      <motion.header 
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg border-b border-teal-100 shadow-sm"
      >
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Logo */}
            <motion.div 
              className="flex items-center gap-2 cursor-pointer"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <div className="bg-gradient-to-br from-teal-500 to-blue-600 p-2 rounded-xl">
                <Pill className="text-white" size={24} />
              </div>
              <div className="hidden md:block">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
                  ONE MEDI
                </h1>
                <p className="text-xs text-gray-500">One Stop for Medical Needs</p>
              </div>
            </motion.div>

            {/* Search Bar */}
            <div className="flex-1 max-w-2xl hidden md:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <Input
                  placeholder="Search medicines, tests, doctors..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-6 rounded-full border-2 border-gray-200 focus:border-teal-500 transition-all"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="relative">
                <User size={20} />
              </Button>
              
              <Button 
                variant="ghost" 
                size="icon" 
                className="relative"
                onClick={() => setShowCart(true)}
              >
                <ShoppingCart size={20} />
                {cart.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {cart.length}
                  </span>
                )}
              </Button>

              <Button 
                variant="ghost" 
                size="icon" 
                className="md:hidden"
                onClick={() => setShowMobileMenu(!showMobileMenu)}
              >
                {showMobileMenu ? <X size={20} /> : <Menu size={20} />}
              </Button>
            </div>
          </div>

          {/* Mobile Search */}
          <div className="mt-3 md:hidden">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <Input
                placeholder="Search medicines..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 rounded-full border-2 border-gray-200 focus:border-teal-500"
              />
            </div>
          </div>
        </div>
      </motion.header>

      {/* Services Banner */}
      <div className="bg-gradient-to-r from-teal-600 via-blue-600 to-purple-600 py-4">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-6 overflow-x-auto scrollbar-hide">
            {[
              { icon: Pill, label: 'Medicines', active: true },
              { icon: TestTube, label: 'Lab Tests' },
              { icon: Stethoscope, label: 'Doctors' },
              { icon: HomeIcon, label: 'Home Care' },
              { icon: Heart, label: 'Health Plans' },
            ].map((service, idx) => {
              const containerClasses = `flex flex-col items-center gap-1 cursor-pointer min-w-fit ${service.active ? 'opacity-100' : 'opacity-70'}`;
              const iconBgClasses = `p-3 rounded-xl ${service.active ? 'bg-white' : 'bg-white/20'}`;
              const iconClasses = service.active ? 'text-teal-600' : 'text-white';
              
              return (
                <motion.div
                  key={idx}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className={containerClasses}
                >
                  <div className={iconBgClasses}>
                    <service.icon 
                      size={24} 
                      className={iconClasses} 
                    />
                  </div>
                  <span className="text-xs text-white font-medium">{service.label}</span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="bg-white border-b border-gray-200">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3 overflow-x-auto scrollbar-hide">
            <Button
              variant={selectedCategory === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory('all')}
              className="rounded-full whitespace-nowrap"
            >
              All Medicines
            </Button>
            {categories.map((cat) => (
              <Button
                key={cat.category}
                variant={selectedCategory === cat.category ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(cat.category)}
                className="rounded-full whitespace-nowrap"
              >
                {cat.category} ({cat.count})
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Offer Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-6 text-white"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-2">Special Offer!</h2>
              <p className="text-white/90">Get up to 25% off on all medicines</p>
            </div>
            <Percent size={48} className="opacity-80" />
          </div>
        </motion.div>

        {/* Medicines Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="bg-gray-200 h-40 rounded-lg mb-4"></div>
                  <div className="bg-gray-200 h-4 rounded mb-2"></div>
                  <div className="bg-gray-200 h-3 rounded w-2/3"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <motion.div 
            className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6"
            layout
          >
            {medicines.map((medicine, idx) => (
              <motion.div
                key={medicine.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ y: -5 }}
              >
                <Card className="h-full cursor-pointer hover:shadow-xl transition-all border-2 hover:border-teal-300">
                  <CardContent className="p-4" onClick={() => viewMedicineDetails(medicine.id)}>
                    <div className="relative mb-4">
                      <img
                        src={medicine.image_url}
                        alt={medicine.name}
                        className="w-full h-40 object-cover rounded-lg"
                      />
                      {medicine.requires_prescription && (
                        <Badge className="absolute top-2 right-2 bg-red-500">
                          Rx
                        </Badge>
                      )}
                      {medicine.variants && medicine.variants[0]?.discount_percent > 0 && (
                        <Badge className="absolute top-2 left-2 bg-orange-500">
                          {medicine.variants[0].discount_percent}% OFF
                        </Badge>
                      )}
                    </div>
                    
                    <h3 className="font-semibold text-lg mb-1 line-clamp-1">{medicine.name}</h3>
                    <p className="text-sm text-gray-500 mb-2 line-clamp-1">{medicine.manufacturer}</p>
                    
                    {medicine.variants && medicine.variants[0] && (
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-xl font-bold text-teal-600">
                          ₹{medicine.variants[0].price}
                        </span>
                        {medicine.variants[0].mrp > medicine.variants[0].price && (
                          <span className="text-sm text-gray-400 line-through">
                            ₹{medicine.variants[0].mrp}
                          </span>
                        )}
                      </div>
                    )}

                    <Button 
                      className="w-full rounded-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (medicine.variants && medicine.variants[0]) {
                          addToCart(medicine.variants[0].id);
                        }
                      }}
                    >
                      <ShoppingCart size={16} className="mr-2" />
                      Add to Cart
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        )}

        {!loading && medicines.length === 0 && (
          <div className="text-center py-12">
            <Package size={64} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">No medicines found</p>
          </div>
        )}
      </main>

      {/* Medicine Details Dialog */}
      <Dialog open={!!selectedMedicine} onOpenChange={() => setSelectedMedicine(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedMedicine && (
            <div>
              <DialogHeader>
                <DialogTitle className="text-2xl">{selectedMedicine.name}</DialogTitle>
                <DialogDescription>{selectedMedicine.manufacturer}</DialogDescription>
              </DialogHeader>

              <div className="mt-6 space-y-6">
                <div className="flex gap-6">
                  <img
                    src={selectedMedicine.image_url}
                    alt={selectedMedicine.name}
                    className="w-64 h-64 object-cover rounded-lg"
                  />
                  
                  <div className="flex-1">
                    <div className="mb-4">
                      <h3 className="font-semibold mb-2">Select Pack Size</h3>
                      <div className="space-y-2">
                        {selectedMedicine.variants?.map((variant: any) => (
                          <div
                            key={variant.id}
                            className={`p-3 border-2 rounded-lg cursor-pointer transition-all ${
                              selectedVariant?.id === variant.id
                                ? 'border-teal-500 bg-teal-50'
                                : 'border-gray-200 hover:border-teal-300'
                            }`}
                            onClick={() => setSelectedVariant(variant)}
                          >
                            <div className="flex justify-between items-center">
                              <div>
                                <p className="font-medium">{variant.variant_name}</p>
                                <p className="text-sm text-gray-500">{variant.pack_size} {variant.unit}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-xl font-bold text-teal-600">₹{variant.price}</p>
                                {variant.mrp > variant.price && (
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm text-gray-400 line-through">₹{variant.mrp}</span>
                                    <Badge className="bg-orange-500">{variant.discount_percent}% OFF</Badge>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {selectedMedicine.requires_prescription && (
                      <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <Shield size={20} className="text-red-500" />
                        <span className="text-sm text-red-600">Prescription required for this medicine</span>
                      </div>
                    )}

                    <Button 
                      className="w-full mt-4 py-6 text-lg rounded-full"
                      onClick={() => {
                        if (selectedVariant) {
                          addToCart(selectedVariant.id);
                          setSelectedMedicine(null);
                        }
                      }}
                      disabled={!selectedVariant}
                    >
                      <ShoppingCart className="mr-2" />
                      Add to Cart - ₹{selectedVariant?.price || 0}
                    </Button>
                  </div>
                </div>

                <Separator />

                <div>
                  <h3 className="font-semibold text-lg mb-3">Product Information</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium text-sm text-gray-500 mb-1">Salt Composition</h4>
                      <p className="text-sm">{selectedMedicine.salt_composition}</p>
                    </div>
                    <div>
                      <h4 className="font-medium text-sm text-gray-500 mb-1">Category</h4>
                      <p className="text-sm">{selectedMedicine.category}</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Usage Instructions</h4>
                  <p className="text-sm text-gray-600">{selectedMedicine.usage_instructions}</p>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Side Effects</h4>
                  <p className="text-sm text-gray-600">{selectedMedicine.side_effects}</p>
                </div>

                {/* Alternatives Section */}
                {(selectedMedicine.alternatives?.generic?.length > 0 || 
                  selectedMedicine.alternatives?.branded?.length > 0) && (
                  <div>
                    <Separator className="mb-4" />
                    <h3 className="font-semibold text-lg mb-4">Available Alternatives</h3>
                    
                    <Tabs defaultValue="generic" className="w-full">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="generic">
                          Generic Alternatives ({selectedMedicine.alternatives?.generic?.length || 0})
                        </TabsTrigger>
                        <TabsTrigger value="branded">
                          Branded Alternatives ({selectedMedicine.alternatives?.branded?.length || 0})
                        </TabsTrigger>
                      </TabsList>
                      
                      <TabsContent value="generic" className="space-y-3">
                        {selectedMedicine.alternatives?.generic?.map((alt: any) => (
                          <Card key={alt.id} className="p-4">
                            <div className="flex justify-between items-center">
                              <div>
                                <h4 className="font-semibold">{alt.name}</h4>
                                <p className="text-sm text-gray-500">{alt.manufacturer}</p>
                              </div>
                              <div className="text-right">
                                {alt.variants && alt.variants[0] && (
                                  <>
                                    <p className="text-lg font-bold text-green-600">
                                      ₹{alt.variants[0].price}
                                    </p>
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      onClick={() => viewMedicineDetails(alt.id)}
                                    >
                                      View Details
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          </Card>
                        ))}
                      </TabsContent>
                      
                      <TabsContent value="branded" className="space-y-3">
                        {selectedMedicine.alternatives?.branded?.map((alt: any) => (
                          <Card key={alt.id} className="p-4">
                            <div className="flex justify-between items-center">
                              <div>
                                <h4 className="font-semibold">{alt.name}</h4>
                                <p className="text-sm text-gray-500">{alt.manufacturer}</p>
                              </div>
                              <div className="text-right">
                                {alt.variants && alt.variants[0] && (
                                  <>
                                    <p className="text-lg font-bold text-blue-600">
                                      ₹{alt.variants[0].price}
                                    </p>
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      onClick={() => viewMedicineDetails(alt.id)}
                                    >
                                      View Details
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          </Card>
                        ))}
                      </TabsContent>
                    </Tabs>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Cart Sidebar */}
      <Dialog open={showCart} onOpenChange={setShowCart}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Your Cart</DialogTitle>
            <DialogDescription>
              {cart.length} {cart.length === 1 ? 'item' : 'items'} in your cart
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            {cart.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingCart size={64} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">Your cart is empty</p>
                <Button className="mt-4" onClick={() => setShowCart(false)}>
                  Continue Shopping
                </Button>
              </div>
            ) : (
              <>
                {cart.map((item) => (
                  <Card key={item.id}>
                    <CardContent className="p-4">
                      <div className="flex gap-4">
                        <img
                          src={item.medicine_image}
                          alt={item.medicine_name}
                          className="w-20 h-20 object-cover rounded-lg"
                        />
                        <div className="flex-1">
                          <h4 className="font-semibold">{item.medicine_name}</h4>
                          <p className="text-sm text-gray-500">{item.variant_name}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="font-bold text-teal-600">₹{item.price}</span>
                            {item.mrp > item.price && (
                              <span className="text-sm text-gray-400 line-through">₹{item.mrp}</span>
                            )}
                          </div>
                          
                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center gap-2">
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8"
                                onClick={() => {
                                  if (item.quantity > 1) {
                                    updateCartQuantity(item.id, item.quantity - 1);
                                  }
                                }}
                              >
                                <Minus size={16} />
                              </Button>
                              <span className="w-8 text-center font-medium">{item.quantity}</span>
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8"
                                onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                              >
                                <Plus size={16} />
                              </Button>
                            </div>
                            
                            <Button
                              size="icon"
                              variant="ghost"
                              className="text-red-500 hover:text-red-600 hover:bg-red-50"
                              onClick={() => removeFromCart(item.id)}
                            >
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal</span>
                    <span>₹{cartTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Delivery</span>
                    <span className="text-green-600">FREE</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span className="text-teal-600">₹{cartTotal.toFixed(2)}</span>
                  </div>
                </div>

                <Button 
                  className="w-full py-6 text-lg rounded-full"
                  onClick={placeOrder}
                >
                  <Check className="mr-2" />
                  Place Order (Mock Payment)
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-3 z-40">
        <div className="flex justify-around items-center">
          <Button variant="ghost" size="sm" className="flex-col h-auto py-2">
            <HomeIcon size={20} />
            <span className="text-xs mt-1">Home</span>
          </Button>
          <Button variant="ghost" size="sm" className="flex-col h-auto py-2">
            <TestTube size={20} />
            <span className="text-xs mt-1">Tests</span>
          </Button>
          <Button variant="ghost" size="sm" className="flex-col h-auto py-2" onClick={() => setShowCart(true)}>
            <div className="relative">
              <ShoppingCart size={20} />
              {cart.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                  {cart.length}
                </span>
              )}
            </div>
            <span className="text-xs mt-1">Cart</span>
          </Button>
          <Button variant="ghost" size="sm" className="flex-col h-auto py-2">
            <User size={20} />
            <span className="text-xs mt-1">Profile</span>
          </Button>
        </div>
      </div>

      <Toaster />
    </div>
  );
}
