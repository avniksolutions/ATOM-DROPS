// Demo data used until the backend marketplace API is connected.
export interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  condition: 'Excellent' | 'Good' | 'Fair';
  location: string;
  rating: number;
  verified: boolean;
  refurbished: boolean;
  image: string;
}

export const featuredProducts: Product[] = [
  { id: 1, name: 'iPhone 13 (128GB)', category: 'Smartphones', price: 52000, condition: 'Good', location: 'Dhaka', rating: 4.8, verified: true, refurbished: false, image: '/images/products/1.jpg' },
  { id: 2, name: 'MacBook Air M1', category: 'Laptops', price: 72000, condition: 'Excellent', location: 'Chattogram', rating: 4.9, verified: true, refurbished: true, image: '/images/products/2.jpg' },
  { id: 3, name: 'Samsung Galaxy S22', category: 'Smartphones', price: 38000, condition: 'Good', location: 'Sylhet', rating: 4.6, verified: true, refurbished: false, image: '/images/products/3.jpg' },
  { id: 4, name: 'Dell Laptop i7 16GB', category: 'Laptops', price: 68500, condition: 'Good', location: 'Dhaka', rating: 4.7, verified: true, refurbished: false, image: '/images/products/4.jpg' },
  { id: 5, name: 'Canon EOS 700D Camera', category: 'Cameras', price: 28000, condition: 'Good', location: 'Rajshahi', rating: 4.5, verified: false, refurbished: false, image: '/images/products/5.jpg' },
  { id: 6, name: 'Office Chair Premium', category: 'Furniture', price: 8500, condition: 'Good', location: 'Dhaka', rating: 4.4, verified: true, refurbished: false, image: '/images/products/6.jpg' },
  { id: 7, name: 'PlayStation 5 Console', category: 'Gaming', price: 65000, condition: 'Excellent', location: 'Dhaka', rating: 4.8, verified: true, refurbished: false, image: '/images/products/7.jpg' },
  { id: 8, name: 'Samsung Refrigerator 340L', category: 'Home Appliances', price: 32000, condition: 'Good', location: 'Khulna', rating: 4.3, verified: true, refurbished: false, image: '/images/products/8.jpg' },
];

export const repairCategories = [
  { key: 'repair.smartphone', count: 142, price: '৳500 - ৳3,500', image: '/images/repairs/smartphone.jpg' },
  { key: 'repair.laptop', count: 98, price: '৳800 - ৳5,000', image: '/images/repairs/laptop.jpg' },
  { key: 'repair.appliance', count: 76, price: '৳1,000 - ৳6,000', image: '/images/repairs/appliance.jpg' },
] as const;

export const formatTaka = (n: number) => '৳' + n.toLocaleString('en-IN');
