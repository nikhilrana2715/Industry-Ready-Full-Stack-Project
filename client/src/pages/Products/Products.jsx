import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { productAPI, categoryAPI } from '../../services/api';
import mockProducts, { mockCategories } from '../../data/mockProducts';
import ProductCard from '../../components/ProductCard/ProductCard';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import Pagination from '../../components/Pagination/Pagination';
import './Products.css';

const ITEMS_PER_PAGE = 9;

/** Apply client-side filtering/sorting to mock data */
const filterMockProducts = ({ search, category, sort, minPrice, maxPrice, page }) => {
  let filtered = [...mockProducts];

  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(
      (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    );
  }
  if (category) {
    filtered = filtered.filter(
      (p) => p.category.toLowerCase().replace(/\s+/g, '-') === category
    );
  }
  if (minPrice) filtered = filtered.filter((p) => p.price >= Number(minPrice));
  if (maxPrice) filtered = filtered.filter((p) => p.price <= Number(maxPrice));

  // Sort
  if (sort === 'price') filtered.sort((a, b) => a.price - b.price);
  else if (sort === '-price') filtered.sort((a, b) => b.price - a.price);
  else if (sort === '-averageRating') filtered.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0));

  const total = filtered.length;
  const start = (page - 1) * ITEMS_PER_PAGE;
  return { products: filtered.slice(start, start + ITEMS_PER_PAGE), total };
};

const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [isDbEmpty, setIsDbEmpty] = useState(false);

  const page = parseInt(searchParams.get('page') || '1');
  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || '-createdAt';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  const [priceInput, setPriceInput] = useState({ min: minPrice, max: maxPrice });

  // Use mock data directly – try API only as an upgrade
  useEffect(() => {
    // Immediately load mock categories
    setCategories(mockCategories);

    // Attempt to upgrade from API if backend is running
    const tryApiCategories = async () => {
      try {
        const response = await categoryAPI.getAll();
        const cats = response?.data;
        if (Array.isArray(cats) && cats.length > 0) {
          setCategories(cats);
        }
      } catch (_e) { /* keep mock data */ }
    };
    tryApiCategories();
  }, []);

  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);

      // First, immediately set mock data so something shows
      const mockResult = filterMockProducts({ search, category, sort, minPrice, maxPrice, page });
      setProducts(mockResult.products);
      setTotalPages(Math.ceil(mockResult.total / ITEMS_PER_PAGE));

      // Then try to upgrade from API
      try {
        const params = {
          page,
          limit: ITEMS_PER_PAGE,
          sort,
          status: 'active',
        };
        if (search) params.search = search;
        if (category) params.category = category;
        if (minPrice) params.minPrice = minPrice;
        if (maxPrice) params.maxPrice = maxPrice;

        const response = await productAPI.getAll(params);
        const apiProducts = Array.isArray(response?.data)
          ? response.data
          : (response?.data?.products || []);

        // Only override mock products if the API actually returns items.
        // If the API returns empty (e.g. empty DB), keep showing the mock products.
        if (Array.isArray(apiProducts) && apiProducts.length > 0) {
          setProducts(apiProducts);
          const totalPagesFromMeta = response?.meta?.pagination?.totalPages;
          const totalItemsFromMeta = response?.meta?.pagination?.totalItems;
          setTotalPages(totalPagesFromMeta || Math.ceil((totalItemsFromMeta || apiProducts.length) / ITEMS_PER_PAGE));
        }
      } catch (_err) {
        // API unavailable – mock data already loaded above
      } finally {
        setLoading(false);
      }
    };
    loadProducts();
  }, [page, search, category, sort, minPrice, maxPrice, isDbEmpty]);

  const updateParam = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const handlePriceApply = (e) => {
    e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    if (priceInput.min) newParams.set('minPrice', priceInput.min);
    else newParams.delete('minPrice');
    if (priceInput.max) newParams.set('maxPrice', priceInput.max);
    else newParams.delete('maxPrice');
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const handleClearFilters = () => {
    setSearchParams({});
    setPriceInput({ min: '', max: '' });
  };

  return (
    <div className="products-page anim-fade-in">
      <div className="products-layout">
        <aside className="card-glass filters-sidebar">
          <div className="filter-section">
            <h3 className="filter-title">Categories</h3>
            <div className="filter-list">
              <label className="filter-option">
                <input
                  type="radio"
                  name="category"
                  checked={!category}
                  onChange={() => updateParam('category', '')}
                />
                All Categories
              </label>
              {categories.map((cat) => (
                <label key={cat._id} className="filter-option">
                  <input
                    type="radio"
                    name="category"
                    checked={category === cat.slug}
                    onChange={() => updateParam('category', cat.slug)}
                  />
                  {cat.name}
                </label>
              ))}
            </div>
          </div>

          <div className="filter-section">
            <h3 className="filter-title">Price Range (₹)</h3>
            <form onSubmit={handlePriceApply} className="filter-list">
              <div className="price-range-inputs">
                <input
                  type="number"
                  placeholder="Min"
                  value={priceInput.min}
                  onChange={(e) => setPriceInput({ ...priceInput, min: e.target.value })}
                  className="form-input price-input"
                />
                <span>-</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={priceInput.max}
                  onChange={(e) => setPriceInput({ ...priceInput, max: e.target.value })}
                  className="form-input price-input"
                />
              </div>
              <button type="submit" className="btn btn-secondary" style={{ padding: '0.4rem' }}>
                Apply Price
              </button>
            </form>
          </div>

          <button className="btn btn-outline" onClick={handleClearFilters}>
            Clear All Filters
          </button>
        </aside>

        <main className="catalog-content">
          <div className="catalog-header">
            <h1 className="catalog-title">
              {search ? `Results for "${search}"` : category ? `Category: ${category}` : 'All Products'}
            </h1>
            <div className="catalog-sort">
              <label htmlFor="sort" className="form-label" style={{ margin: 0 }}>Sort By: </label>
              <select
                id="sort"
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="sort-select"
              >
                <option value="-createdAt">Newest First</option>
                <option value="price">Price: Low to High</option>
                <option value="-price">Price: High to Low</option>
                <option value="-averageRating">Top Rated</option>
              </select>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : (
            <>
              {products.length > 0 ? (
                <div className="catalog-grid">
                  {products.map((p) => (
                    <ProductCard key={p._id || p.id} product={p} />
                  ))}
                </div>
              ) : (
                <div className="card-glass empty-catalog">
                  <h3>No products found match your criteria.</h3>
                </div>
              )}

              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={(p) => updateParam('page', p.toString())}
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default Products;