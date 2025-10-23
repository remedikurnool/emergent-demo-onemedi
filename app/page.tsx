'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, ShoppingCart, Pill, Package, Plus, Minus, Trash2, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Toaster } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';

export default function OneMediApp() {
  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showCart, setShowCart] = useState(false);
  const [userId] = useState('guest-user-123');
  const [loading, setLoading] = useState(true);
  const [selectedVariant, setSelectedVariant] = useState(null);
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
      const res = await fetch('/api/categories');
      const data = await res.json();
      setCategories(data.categories || []);
    } catch (error) {
      console.error('Error:', error);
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
      console.error('Error:', error);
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
      console.error('Error:', error);
    }
  };

  const addToCart = async (variantId) => {
    try {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, variantId, quantity: 1 })
      });

      if (response.ok) {
        loadCart();
        toast({ title: "Added to cart", description: "Item has been added to your cart" });
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const updateCartQuantity = async (cartId, quantity) => {
    try {
      await fetch('/api/cart/' + cartId, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity })
      });
      loadCart();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const removeFromCart = async (cartId) => {
    try {
      await fetch('/api/cart/' + cartId, { method: 'DELETE' });
      loadCart();
      toast({ title: "Removed from cart" });
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const viewMedicineDetails = async (medicineId) => {
    try {
      const response = await fetch('/api/medicines/' + medicineId);
      const data = await response.json();
      setSelectedMedicine(data.medicine);
      if (data.medicine.variants && data.medicine.variants.length > 0) {
        setSelectedVariant(data.medicine.variants[0]);
      }
    } catch (error) {
      console.error('Error:', error);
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
          description: "Payment: ₹" + cartTotal.toFixed(2),
        });
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-blue-50">
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg border-b border-teal-100 shadow-sm">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="bg-gradient-to-br from-teal-500 to-blue-600 p-2 rounded-xl">
                <Pill className="text-white" size={24} />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
                  ONE MEDI
                </h1>
                <p className="text-xs text-gray-500">One Stop for Medical Needs</p>
              </div>
            </div>

            <div className="flex-1 max-w-2xl">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <Input
                  placeholder="Search medicines..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-6 rounded-full border-2 border-gray-200 focus:border-teal-500"
                />
              </div>
            </div>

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
          </div>
        </div>
      </header>

      <div className="bg-white border-b border-gray-200">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3 overflow-x-auto">
            <Button
              variant={selectedCategory === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory('all')}
              className="rounded-full"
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

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8 bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-6 text-white">
          <h2 className="text-2xl font-bold mb-2">Special Offer!</h2>
          <p className="text-white/90">Get up to 25% off on all medicines</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="bg-gray-200 h-40 rounded-lg mb-4"></div>
                  <div className="bg-gray-200 h-4 rounded mb-2"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {medicines.map((medicine) => (
              <motion.div
                key={medicine.id}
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
                        <Badge className="absolute top-2 right-2 bg-red-500">Rx</Badge>
                      )}
                      {medicine.variants && medicine.variants[0]?.discount_percent > 0 && (
                        <Badge className="absolute top-2 left-2 bg-orange-500">
                          {medicine.variants[0].discount_percent}% OFF
                        </Badge>
                      )}
                    </div>
                    
                    <h3 className="font-semibold text-lg mb-1">{medicine.name}</h3>
                    <p className="text-sm text-gray-500 mb-2">{medicine.manufacturer}</p>
                    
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
                      Add to Cart
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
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
                <p className="text-sm text-gray-500">{selectedMedicine.manufacturer}</p>
              </DialogHeader>

              <div className="mt-6 space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <img
                    src={selectedMedicine.image_url}
                    alt={selectedMedicine.name}
                    className="w-full h-64 object-cover rounded-lg"
                  />
                  
                  <div>
                    <h3 className="font-semibold mb-2">Select Pack Size</h3>
                    <div className="space-y-2">
                      {selectedMedicine.variants?.map((variant) => (
                        <div
                          key={variant.id}
                          className={cn(
                            "p-3 border-2 rounded-lg cursor-pointer",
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
                                <span className="text-sm text-gray-400 line-through">₹{variant.mrp}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <Button 
                      className="w-full mt-4 py-6 rounded-full"
                      onClick={() => {
                        if (selectedVariant) {
                          addToCart(selectedVariant.id);
                          setSelectedMedicine(null);
                        }
                      }}
                      disabled={!selectedVariant}
                    >
                      Add to Cart - ₹{selectedVariant?.price || 0}
                    </Button>
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium mb-2">Usage Instructions</h4>
                  <p className="text-sm text-gray-600">{selectedMedicine.usage_instructions}</p>
                </div>

                {/* Alternatives */}
                {(selectedMedicine.alternatives?.generic?.length > 0 || 
                  selectedMedicine.alternatives?.branded?.length > 0) && (
                  <div>
                    <Separator className="mb-4" />
                    <h3 className="font-semibold text-lg mb-4">Available Alternatives</h3>
                    
                    <Tabs defaultValue="generic">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="generic">
                          Generic ({selectedMedicine.alternatives?.generic?.length || 0})
                        </TabsTrigger>
                        <TabsTrigger value="branded">
                          Branded ({selectedMedicine.alternatives?.branded?.length || 0})
                        </TabsTrigger>
                      </TabsList>
                      
                      <TabsContent value="generic" className="space-y-3">
                        {selectedMedicine.alternatives?.generic?.map((alt) => (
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
                                      View
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          </Card>
                        ))}
                      </TabsContent>
                      
                      <TabsContent value="branded" className="space-y-3">
                        {selectedMedicine.alternatives?.branded?.map((alt) => (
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
                                      View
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

      {/* Cart Dialog */}
      <Dialog open={showCart} onOpenChange={setShowCart}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Your Cart</DialogTitle>
            <DialogDescription>
              {cart.length} items in your cart
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            {cart.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingCart size={64} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">Your cart is empty</p>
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
                              <span className="w-8 text-center">{item.quantity}</span>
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
                              className="text-red-500"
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
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span className="text-teal-600">₹{cartTotal.toFixed(2)}</span>
                  </div>
                </div>

                <Button 
                  className="w-full py-6 rounded-full"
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

      <Toaster />
    </div>
  );
}
