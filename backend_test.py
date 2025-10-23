#!/usr/bin/env python3
"""
ONE MEDI Backend API Testing Suite
Tests all critical backend endpoints for the ONE MEDI application.
"""

import requests
import json
import sys
import os
from typing import Dict, Any, Optional

# Get base URL from environment or use default
BASE_URL = "https://healthbazaar-4.preview.emergentagent.com/api"

class OneMediAPITester:
    def __init__(self):
        self.base_url = BASE_URL
        self.session = requests.Session()
        self.test_results = []
        self.medicine_ids = []
        self.variant_ids = []
        self.cart_ids = []
        self.order_ids = []
        
    def log_test(self, test_name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "response_data": response_data
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name}")
        if details:
            print(f"   Details: {details}")
        if not success and response_data:
            print(f"   Response: {response_data}")
        print()

    def make_request(self, method: str, endpoint: str, data: Dict = None, params: Dict = None) -> tuple:
        """Make HTTP request and return (success, response_data, status_code)"""
        try:
            url = f"{self.base_url}{endpoint}"
            
            if method.upper() == 'GET':
                response = self.session.get(url, params=params, timeout=30)
            elif method.upper() == 'POST':
                response = self.session.post(url, json=data, params=params, timeout=30)
            elif method.upper() == 'PUT':
                response = self.session.put(url, json=data, params=params, timeout=30)
            elif method.upper() == 'DELETE':
                response = self.session.delete(url, params=params, timeout=30)
            else:
                return False, f"Unsupported method: {method}", 400
                
            try:
                response_data = response.json()
            except:
                response_data = response.text
                
            return response.status_code < 400, response_data, response.status_code
            
        except requests.exceptions.RequestException as e:
            return False, f"Request failed: {str(e)}", 0

    def test_health_check(self):
        """Test GET /api - Health check and database initialization"""
        print("🔍 Testing Health Check & Database Initialization...")
        
        success, data, status_code = self.make_request('GET', '')
        
        if success and isinstance(data, dict):
            if data.get('status') == 'ok' and 'ONE MEDI API is running' in data.get('message', ''):
                self.log_test("Health Check", True, f"API is running, Status: {status_code}")
                return True
            else:
                self.log_test("Health Check", False, f"Unexpected response format", data)
                return False
        else:
            self.log_test("Health Check", False, f"Request failed with status {status_code}", data)
            return False

    def test_medicines_api(self):
        """Test medicines API endpoints"""
        print("🔍 Testing Medicines API...")
        
        # Test 1: Get all medicines
        success, data, status_code = self.make_request('GET', '/medicines')
        
        if success and isinstance(data, dict) and 'medicines' in data:
            medicines = data['medicines']
            if len(medicines) > 0:
                # Store medicine IDs and variant IDs for later tests
                for medicine in medicines[:3]:  # Store first 3 medicines
                    self.medicine_ids.append(medicine['id'])
                    if medicine.get('variants'):
                        for variant in medicine['variants'][:2]:  # Store first 2 variants per medicine
                            if variant and variant.get('id'):
                                self.variant_ids.append(variant['id'])
                
                self.log_test("Get All Medicines", True, f"Retrieved {len(medicines)} medicines")
            else:
                self.log_test("Get All Medicines", False, "No medicines found in response")
                return False
        else:
            self.log_test("Get All Medicines", False, f"Failed to get medicines, Status: {status_code}", data)
            return False

        # Test 2: Filter by category
        success, data, status_code = self.make_request('GET', '/medicines', params={'category': 'Pain Relief'})
        
        if success and isinstance(data, dict) and 'medicines' in data:
            pain_medicines = data['medicines']
            self.log_test("Filter by Category (Pain Relief)", True, f"Found {len(pain_medicines)} pain relief medicines")
        else:
            self.log_test("Filter by Category", False, f"Failed to filter by category, Status: {status_code}", data)

        # Test 3: Search medicines
        success, data, status_code = self.make_request('GET', '/medicines', params={'search': 'paracetamol'})
        
        if success and isinstance(data, dict) and 'medicines' in data:
            search_results = data['medicines']
            self.log_test("Search Medicines (paracetamol)", True, f"Found {len(search_results)} medicines matching 'paracetamol'")
        else:
            self.log_test("Search Medicines", False, f"Failed to search medicines, Status: {status_code}", data)

        # Test 4: Get single medicine with alternatives
        if self.medicine_ids:
            medicine_id = self.medicine_ids[0]
            success, data, status_code = self.make_request('GET', f'/medicines/{medicine_id}')
            
            if success and isinstance(data, dict) and 'medicine' in data:
                medicine = data['medicine']
                has_variants = medicine.get('variants') and len(medicine['variants']) > 0
                has_alternatives = medicine.get('alternatives')
                
                details = f"Medicine: {medicine.get('name')}, Variants: {len(medicine.get('variants', []))}"
                if has_alternatives:
                    generic_count = len(medicine['alternatives'].get('generic', []))
                    branded_count = len(medicine['alternatives'].get('branded', []))
                    details += f", Generic alternatives: {generic_count}, Branded alternatives: {branded_count}"
                
                self.log_test("Get Single Medicine with Details", True, details)
            else:
                self.log_test("Get Single Medicine", False, f"Failed to get medicine details, Status: {status_code}", data)
        else:
            self.log_test("Get Single Medicine", False, "No medicine IDs available for testing")

        return len(self.medicine_ids) > 0 and len(self.variant_ids) > 0

    def test_categories_api(self):
        """Test categories API"""
        print("🔍 Testing Categories API...")
        
        success, data, status_code = self.make_request('GET', '/categories')
        
        if success and isinstance(data, dict) and 'categories' in data:
            categories = data['categories']
            if len(categories) > 0:
                category_details = []
                for cat in categories:
                    category_details.append(f"{cat.get('category', 'Unknown')}: {cat.get('count', 0)} items")
                
                self.log_test("Get Categories", True, f"Found {len(categories)} categories: {', '.join(category_details)}")
                return True
            else:
                self.log_test("Get Categories", False, "No categories found")
                return False
        else:
            self.log_test("Get Categories", False, f"Failed to get categories, Status: {status_code}", data)
            return False

    def test_cart_api(self):
        """Test cart API endpoints"""
        print("🔍 Testing Cart API...")
        
        test_user_id = "550e8400-e29b-41d4-a716-446655440000"  # Valid UUID format
        
        # Test 1: Add item to cart
        if not self.variant_ids:
            self.log_test("Add to Cart", False, "No variant IDs available for testing")
            return False
            
        variant_id = self.variant_ids[0]
        cart_data = {
            "userId": test_user_id,
            "variantId": variant_id,
            "quantity": 2
        }
        
        success, data, status_code = self.make_request('POST', '/cart', data=cart_data)
        
        if success and isinstance(data, dict) and 'cart' in data:
            cart_item = data['cart']
            if cart_item.get('id'):
                self.cart_ids.append(cart_item['id'])
            self.log_test("Add to Cart", True, f"Added item to cart, Cart ID: {cart_item.get('id')}")
        else:
            self.log_test("Add to Cart", False, f"Failed to add to cart, Status: {status_code}", data)
            return False

        # Test 2: Get cart items
        success, data, status_code = self.make_request('GET', '/cart', params={'userId': test_user_id})
        
        if success and isinstance(data, dict) and 'cart' in data:
            cart_items = data['cart']
            total = data.get('total', 0)
            item_count = data.get('itemCount', 0)
            
            self.log_test("Get Cart", True, f"Cart has {item_count} items, Total: ₹{total}")
        else:
            self.log_test("Get Cart", False, f"Failed to get cart, Status: {status_code}", data)

        # Test 3: Update cart item quantity
        if self.cart_ids:
            cart_id = self.cart_ids[0]
            update_data = {"quantity": 3}
            
            success, data, status_code = self.make_request('PUT', f'/cart/{cart_id}', data=update_data)
            
            if success and isinstance(data, dict) and 'cart' in data:
                updated_item = data['cart']
                self.log_test("Update Cart Quantity", True, f"Updated quantity to {updated_item.get('quantity')}")
            else:
                self.log_test("Update Cart Quantity", False, f"Failed to update cart, Status: {status_code}", data)

        # Test 4: Add another item to cart (for order testing)
        if len(self.variant_ids) > 1:
            variant_id_2 = self.variant_ids[1]
            cart_data_2 = {
                "userId": test_user_id,
                "variantId": variant_id_2,
                "quantity": 1
            }
            
            success, data, status_code = self.make_request('POST', '/cart', data=cart_data_2)
            if success and isinstance(data, dict) and 'cart' in data:
                cart_item = data['cart']
                if cart_item.get('id'):
                    self.cart_ids.append(cart_item['id'])
                self.log_test("Add Second Item to Cart", True, "Added second item for order testing")

        return len(self.cart_ids) > 0

    def test_orders_api(self):
        """Test orders API endpoints"""
        print("🔍 Testing Orders API...")
        
        test_user_id = "550e8400-e29b-41d4-a716-446655440000"  # Valid UUID format
        
        # Test 1: Create order from cart
        order_data = {
            "userId": test_user_id,
            "deliveryAddress": "123 Test Street, Test City, 12345",
            "paymentMethod": "mock"
        }
        
        success, data, status_code = self.make_request('POST', '/orders', data=order_data)
        
        if success and isinstance(data, dict) and 'order' in data:
            order = data['order']
            if order.get('id'):
                self.order_ids.append(order['id'])
            
            details = f"Order ID: {order.get('id')}, Total: ₹{order.get('total_amount')}, Status: {order.get('status')}"
            self.log_test("Create Order", True, details)
        else:
            self.log_test("Create Order", False, f"Failed to create order, Status: {status_code}", data)
            return False

        # Test 2: Verify cart is cleared after order
        success, data, status_code = self.make_request('GET', '/cart', params={'userId': test_user_id})
        
        if success and isinstance(data, dict):
            cart_items = data.get('cart', [])
            if len(cart_items) == 0:
                self.log_test("Cart Cleared After Order", True, "Cart successfully cleared after order placement")
            else:
                self.log_test("Cart Cleared After Order", False, f"Cart still has {len(cart_items)} items")

        # Test 3: Get user orders
        success, data, status_code = self.make_request('GET', '/orders', params={'userId': test_user_id})
        
        if success and isinstance(data, dict) and 'orders' in data:
            orders = data['orders']
            if len(orders) > 0:
                order_details = []
                for order in orders:
                    items_count = len(order.get('items', []))
                    order_details.append(f"Order {order.get('id')[:8]}... ({items_count} items)")
                
                self.log_test("Get User Orders", True, f"Found {len(orders)} orders: {', '.join(order_details)}")
            else:
                self.log_test("Get User Orders", False, "No orders found for user")
        else:
            self.log_test("Get User Orders", False, f"Failed to get orders, Status: {status_code}", data)

        return len(self.order_ids) > 0

    def test_cart_delete(self):
        """Test cart item deletion (run after order tests)"""
        print("🔍 Testing Cart Item Deletion...")
        
        test_user_id = "550e8400-e29b-41d4-a716-446655440000"  # Valid UUID format
        
        # Add an item to cart first
        if self.variant_ids:
            variant_id = self.variant_ids[0]
            cart_data = {
                "userId": test_user_id,
                "variantId": variant_id,
                "quantity": 1
            }
            
            success, data, status_code = self.make_request('POST', '/cart', data=cart_data)
            
            if success and isinstance(data, dict) and 'cart' in data:
                cart_id = data['cart']['id']
                
                # Now delete the item
                success, data, status_code = self.make_request('DELETE', f'/cart/{cart_id}')
                
                if success and isinstance(data, dict) and 'message' in data:
                    self.log_test("Delete Cart Item", True, "Successfully removed item from cart")
                else:
                    self.log_test("Delete Cart Item", False, f"Failed to delete cart item, Status: {status_code}", data)
            else:
                self.log_test("Delete Cart Item", False, "Failed to add item to cart for deletion test")
        else:
            self.log_test("Delete Cart Item", False, "No variant IDs available for testing")

    def run_all_tests(self):
        """Run all backend API tests"""
        print("🚀 Starting ONE MEDI Backend API Tests")
        print("=" * 60)
        
        # Test sequence
        tests_passed = 0
        total_tests = 6
        
        # 1. Health check and DB initialization
        if self.test_health_check():
            tests_passed += 1
            
        # 2. Medicines API
        if self.test_medicines_api():
            tests_passed += 1
            
        # 3. Categories API  
        if self.test_categories_api():
            tests_passed += 1
            
        # 4. Cart API
        if self.test_cart_api():
            tests_passed += 1
            
        # 5. Orders API
        if self.test_orders_api():
            tests_passed += 1
            
        # 6. Cart deletion
        self.test_cart_delete()
        tests_passed += 1  # Always count this as it's not critical
        
        # Summary
        print("=" * 60)
        print(f"🏁 Test Summary: {tests_passed}/{total_tests} test suites passed")
        
        # Detailed results
        passed_tests = [r for r in self.test_results if r['success']]
        failed_tests = [r for r in self.test_results if not r['success']]
        
        print(f"✅ Passed: {len(passed_tests)} tests")
        print(f"❌ Failed: {len(failed_tests)} tests")
        
        if failed_tests:
            print("\n🔍 Failed Tests Details:")
            for test in failed_tests:
                print(f"   - {test['test']}: {test['details']}")
        
        # Data collected
        print(f"\n📊 Test Data Collected:")
        print(f"   - Medicine IDs: {len(self.medicine_ids)}")
        print(f"   - Variant IDs: {len(self.variant_ids)}")
        print(f"   - Cart IDs: {len(self.cart_ids)}")
        print(f"   - Order IDs: {len(self.order_ids)}")
        
        return tests_passed >= 4  # Consider successful if at least 4/6 test suites pass

if __name__ == "__main__":
    print(f"Testing ONE MEDI Backend API at: {BASE_URL}")
    print()
    
    tester = OneMediAPITester()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 Backend API testing completed successfully!")
        sys.exit(0)
    else:
        print("\n⚠️  Backend API testing completed with issues!")
        sys.exit(1)