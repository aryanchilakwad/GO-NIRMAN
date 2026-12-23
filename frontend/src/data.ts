import type { Product, Vendor } from './types'

export const products: Product[] = [
  {
    id: 'opc-cement', name: 'UltraTech Cement — OPC 53 Grade', category: 'Cement', price: 385, unit: '50 kg bag',
    rating: 4.8, reviews: 248, vendorId: 'sharma-buildmart', vendor: 'Sharma Buildmart', image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=85',
    badge: 'Bestseller', description: 'High-strength Portland cement engineered for demanding structural applications. Consistent quality, reliable setting time, and trusted by builders across India.',
    stock: 1200, specs: ['53 MPa compressive strength', 'IS 12269 certified', 'Fresh batch · Jun 2025', 'Suitable for RCC construction'],
  },
  {
    id: 'tmt-12mm', name: 'Tata Tiscon 550 SD TMT Bar', category: 'Steel', price: 685, unit: '12 mm · 12 m', rating: 4.9, reviews: 186, vendorId: 'mahalaxmi-steels', vendor: 'Mahalaxmi Steels', image: 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=900&q=85',
    badge: 'Top rated', description: 'Earthquake-resistant, high-ductility reinforcement steel with superior bendability and bonding for long-lasting structures.', stock: 450, specs: ['Fe 550 SD grade', 'IS 1786 certified', 'Thermo-mechanically treated', 'Corrosion resistant'],
  },
  {
    id: 'river-sand', name: 'Washed River Sand — Premium', category: 'Sand & Aggregates', price: 2_450, unit: 'ton', rating: 4.7, reviews: 92, vendorId: 'greenfield-aggregates', vendor: 'Greenfield Aggregates', image: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=900&q=85',
    description: 'Clean, double-washed river sand with carefully controlled silt content. Ideal for fine plastering, masonry, and premium concrete mixes.', stock: 80, specs: ['Zone II grading', 'Silt content below 3%', 'Double washed', 'On-site weighbridge'],
  },
  {
    id: 'asian-paints', name: 'Asian Paints Royale Luxury Emulsion', category: 'Paints & Finishes', price: 3_250, unit: '20 L bucket', rating: 4.8, reviews: 134, vendorId: 'color-co-house', vendor: 'Color Co. House', image: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=900&q=85',
    badge: 'Popular', description: 'A premium interior emulsion delivering a rich, silky finish with excellent washability and a low-odour formulation.', stock: 95, specs: ['High washability', 'Low VOC formulation', 'Coverage: 220–260 sq ft/L', 'Available in 1,800+ shades'],
  },
  {
    id: 'red-bricks', name: 'First-Class Red Clay Bricks', category: 'Bricks & Blocks', price: 9, unit: 'piece', rating: 4.6, reviews: 78, vendorId: 'sharma-buildmart', vendor: 'Sharma Buildmart', image: 'https://images.unsplash.com/photo-1590075865003-e48277faa558?auto=format&fit=crop&w=900&q=85',
    description: 'Kiln-fired, uniform red clay bricks with sharp edges and excellent compressive strength for dependable masonry work.', stock: 6000, specs: ['Compressive strength: 10.5 N/mm²', 'Uniform size & shape', 'Low water absorption', 'Locally kiln-fired'],
  },
  {
    id: 'bath-fixture', name: 'Jaquar Florentine Basin Mixer', category: 'Plumbing', price: 4_890, unit: 'piece', rating: 4.9, reviews: 67, vendorId: 'the-plumbing-store', vendor: 'The Plumbing Store', image: 'https://images.unsplash.com/photo-1620626011761-996317b8d101?auto=format&fit=crop&w=900&q=85',
    description: 'A beautifully balanced chrome-finished basin mixer combining precise water control with timeless bathroom design.', stock: 34, specs: ['Brass body, chrome finish', 'Ceramic cartridge', '7-year warranty', 'Water-saving aerator'],
  },
  {
    id: 'pvc-pipes', name: 'Ashirvad CPVC Pipe — SDR 11', category: 'Plumbing', price: 168, unit: '3 m · 1 inch', rating: 4.7, reviews: 51, vendorId: 'the-plumbing-store', vendor: 'The Plumbing Store', image: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=900&q=85',
    description: 'Reliable hot and cold water plumbing pipe with a smooth bore for consistent flow and easy installation.', stock: 210, specs: ['ASTM D2846 compliant', 'Hot and cold water safe', 'Non-toxic material', '25-year service life'],
  },
  {
    id: 'floor-tile', name: 'Kajaria Eternity Marble-look Tile', category: 'Tiles & Flooring', price: 92, unit: 'sq ft', rating: 4.8, reviews: 114, vendorId: 'color-co-house', vendor: 'Color Co. House', image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85',
    badge: 'New arrival', description: 'Large-format glazed vitrified tile with the subtle movement and luminous polish of natural Italian marble.', stock: 520, specs: ['800 × 1600 mm format', 'Glossy polished surface', '0.08% water absorption', 'Rectified edges'],
  },
]

export const vendors: Vendor[] = [
  { id: 'sharma-buildmart', name: 'Sharma Buildmart', location: 'Whitefield, Bengaluru', rating: 4.8, reviews: 312, products: 146, years: 18, image: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&w=700&q=85', specialty: 'Cement & masonry', verified: true },
  { id: 'mahalaxmi-steels', name: 'Mahalaxmi Steels', location: 'Peenya, Bengaluru', rating: 4.9, reviews: 198, products: 83, years: 22, image: 'https://images.unsplash.com/photo-1567789884554-0b844b597180?auto=format&fit=crop&w=700&q=85', specialty: 'TMT & structural steel', verified: true },
  { id: 'greenfield-aggregates', name: 'Greenfield Aggregates', location: 'Hoskote, Bengaluru', rating: 4.7, reviews: 142, products: 38, years: 12, image: 'https://images.unsplash.com/photo-1516937941344-00b4e0337589?auto=format&fit=crop&w=700&q=85', specialty: 'Sand & aggregates', verified: true },
  { id: 'color-co-house', name: 'Color Co. House', location: 'Indiranagar, Bengaluru', rating: 4.8, reviews: 217, products: 204, years: 15, image: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=700&q=85', specialty: 'Paints, tiles & finishes', verified: true },
  { id: 'the-plumbing-store', name: 'The Plumbing Store', location: 'Jayanagar, Bengaluru', rating: 4.9, reviews: 96, products: 121, years: 9, image: 'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=700&q=85', specialty: 'Plumbing & bathware', verified: true },
]

export const categories = [
  { name: 'Cement', icon: '◉', count: '120+ products', image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80' },
  { name: 'Steel', icon: '⌁', count: '85+ products', image: 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=600&q=80' },
  { name: 'Bricks & Blocks', icon: '▦', count: '64+ products', image: 'https://images.unsplash.com/photo-1590075865003-e48277faa558?auto=format&fit=crop&w=600&q=80' },
  { name: 'Sand & Aggregates', icon: '◌', count: '42+ products', image: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=600&q=80' },
  { name: 'Paints & Finishes', icon: '◒', count: '190+ products', image: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=600&q=80' },
  { name: 'Tiles & Flooring', icon: '▧', count: '160+ products', image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=600&q=80' },
  { name: 'Plumbing', icon: '⌇', count: '140+ products', image: 'https://images.unsplash.com/photo-1620626011761-996317b8d101?auto=format&fit=crop&w=600&q=80' },
  { name: 'Electrical', icon: 'ϟ', count: '110+ products', image: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=600&q=80' },
]
