from django.core.management.base import BaseCommand
from products.models import Category, Product


CATEGORIES = [
    {'name': 'Solvents & Degreasers', 'description': 'Industrial solvents, degreasers, and cleaning agents for heavy-duty applications.'},
    {'name': 'Acids & Bases', 'description': 'Mineral acids, organic acids, and alkaline solutions for chemical processing.'},
    {'name': 'Surface Treatment', 'description': 'Coatings, primers, rust inhibitors, and surface preparation chemicals.'},
    {'name': 'Water Treatment', 'description': 'Flocculants, disinfectants, pH adjusters, and water purification chemicals.'},
    {'name': 'Lubricants & Oils', 'description': 'Industrial lubricants, cutting oils, hydraulic fluids, and greases.'},
]

PRODUCTS = [
    # Solvents & Degreasers (6)
    {'name': 'Acetone Technical Grade', 'sku': 'SOL-001', 'category': 'Solvents & Degreasers', 'description': 'High-purity acetone for industrial cleaning, degreasing, and paint thinning. Fast-evaporating solvent suitable for metal preparation.', 'unit': 'L', 'price_per_unit': 8.50, 'stock_quantity': 500, 'low_stock_threshold': 50},
    {'name': 'Isopropyl Alcohol 99%', 'sku': 'SOL-002', 'category': 'Solvents & Degreasers', 'description': 'Ultra-pure isopropyl alcohol for electronics cleaning, surface preparation, and laboratory use.', 'unit': 'L', 'price_per_unit': 12.75, 'stock_quantity': 350, 'low_stock_threshold': 40},
    {'name': 'Toluene Industrial', 'sku': 'SOL-003', 'category': 'Solvents & Degreasers', 'description': 'Industrial-grade toluene for paint dissolving, adhesive manufacturing, and chemical synthesis.', 'unit': 'L', 'price_per_unit': 9.20, 'stock_quantity': 280, 'low_stock_threshold': 30},
    {'name': 'MEK (Methyl Ethyl Ketone)', 'sku': 'SOL-004', 'category': 'Solvents & Degreasers', 'description': 'Versatile solvent for lacquers, varnishes, and adhesive formulations. Excellent dissolving power.', 'unit': 'L', 'price_per_unit': 11.00, 'stock_quantity': 200, 'low_stock_threshold': 25},
    {'name': 'Heavy-Duty Degreaser Concentrate', 'sku': 'SOL-005', 'category': 'Solvents & Degreasers', 'description': 'Alkaline degreaser concentrate for removing oils, greases, and carbon deposits from machinery.', 'unit': 'L', 'price_per_unit': 15.50, 'stock_quantity': 150, 'low_stock_threshold': 20},
    {'name': 'Ethyl Acetate', 'sku': 'SOL-006', 'category': 'Solvents & Degreasers', 'description': 'Low-toxicity solvent for coatings, inks, and adhesive applications. Pleasant fruity odor.', 'unit': 'L', 'price_per_unit': 10.30, 'stock_quantity': 180, 'low_stock_threshold': 20},

    # Acids & Bases (6)
    {'name': 'Hydrochloric Acid 33%', 'sku': 'ACB-001', 'category': 'Acids & Bases', 'description': 'Technical-grade hydrochloric acid for metal pickling, pH adjustment, and chemical processing.', 'unit': 'L', 'price_per_unit': 6.80, 'stock_quantity': 400, 'low_stock_threshold': 50},
    {'name': 'Sulfuric Acid 98%', 'sku': 'ACB-002', 'category': 'Acids & Bases', 'description': 'Concentrated sulfuric acid for battery manufacturing, metal treatment, and chemical synthesis.', 'unit': 'L', 'price_per_unit': 7.50, 'stock_quantity': 300, 'low_stock_threshold': 40},
    {'name': 'Sodium Hydroxide Flakes', 'sku': 'ACB-003', 'category': 'Acids & Bases', 'description': 'Caustic soda flakes for soap production, drain cleaning, and pH control in water treatment.', 'unit': 'kg', 'price_per_unit': 5.20, 'stock_quantity': 600, 'low_stock_threshold': 60},
    {'name': 'Phosphoric Acid 85%', 'sku': 'ACB-004', 'category': 'Acids & Bases', 'description': 'Food-grade phosphoric acid for rust removal, metal cleaning, and beverage manufacturing.', 'unit': 'L', 'price_per_unit': 9.80, 'stock_quantity': 250, 'low_stock_threshold': 30},
    {'name': 'Citric Acid Anhydrous', 'sku': 'ACB-005', 'category': 'Acids & Bases', 'description': 'Food-safe citric acid powder for descaling, cleaning, and food processing applications.', 'unit': 'kg', 'price_per_unit': 4.50, 'stock_quantity': 800, 'low_stock_threshold': 80},
    {'name': 'Potassium Hydroxide Pellets', 'sku': 'ACB-006', 'category': 'Acids & Bases', 'description': 'High-purity KOH pellets for liquid soap manufacturing, biodiesel production, and electrolyte solutions.', 'unit': 'kg', 'price_per_unit': 8.90, 'stock_quantity': 5, 'low_stock_threshold': 30},

    # Surface Treatment (6)
    {'name': 'Zinc Phosphate Coating', 'sku': 'SUR-001', 'category': 'Surface Treatment', 'description': 'Zinc phosphate conversion coating for steel and iron corrosion protection before painting.', 'unit': 'L', 'price_per_unit': 22.50, 'stock_quantity': 120, 'low_stock_threshold': 15},
    {'name': 'Rust Inhibitor Concentrate', 'sku': 'SUR-002', 'category': 'Surface Treatment', 'description': 'Water-soluble rust preventive for short-term and in-process corrosion protection of metal parts.', 'unit': 'L', 'price_per_unit': 18.75, 'stock_quantity': 90, 'low_stock_threshold': 10},
    {'name': 'Alkaline Cleaner Pre-Treatment', 'sku': 'SUR-003', 'category': 'Surface Treatment', 'description': 'Multi-stage alkaline cleaner for removing oils before phosphating and electroplating.', 'unit': 'L', 'price_per_unit': 14.20, 'stock_quantity': 200, 'low_stock_threshold': 25},
    {'name': 'Chrome-Free Passivation', 'sku': 'SUR-004', 'category': 'Surface Treatment', 'description': 'Environmentally friendly trivalent chromium passivation for zinc and zinc-alloy plated parts.', 'unit': 'L', 'price_per_unit': 35.00, 'stock_quantity': 60, 'low_stock_threshold': 8},
    {'name': 'Iron Phosphate Solution', 'sku': 'SUR-005', 'category': 'Surface Treatment', 'description': 'Iron phosphate coating for light-duty corrosion protection and paint adhesion on steel surfaces.', 'unit': 'L', 'price_per_unit': 16.40, 'stock_quantity': 140, 'low_stock_threshold': 15},
    {'name': 'Acid Pickling Solution', 'sku': 'SUR-006', 'category': 'Surface Treatment', 'description': 'Inhibited acid pickle for removing mill scale, rust, and oxide from steel before surface finishing.', 'unit': 'L', 'price_per_unit': 11.80, 'stock_quantity': 180, 'low_stock_threshold': 20},

    # Water Treatment (6)
    {'name': 'Polyaluminium Chloride (PAC)', 'sku': 'WAT-001', 'category': 'Water Treatment', 'description': 'High-efficiency coagulant for turbidity removal and clarification of industrial wastewater.', 'unit': 'kg', 'price_per_unit': 3.80, 'stock_quantity': 1000, 'low_stock_threshold': 100},
    {'name': 'Sodium Hypochlorite 12%', 'sku': 'WAT-002', 'category': 'Water Treatment', 'description': 'Liquid chlorine solution for water disinfection, cooling tower treatment, and sanitation.', 'unit': 'L', 'price_per_unit': 2.50, 'stock_quantity': 1500, 'low_stock_threshold': 150},
    {'name': 'Anionic Polyelectrolyte', 'sku': 'WAT-003', 'category': 'Water Treatment', 'description': 'High molecular weight flocculant for sludge dewatering and suspended solids removal.', 'unit': 'kg', 'price_per_unit': 28.00, 'stock_quantity': 80, 'low_stock_threshold': 10},
    {'name': 'Anti-Scalant Membrane Protector', 'sku': 'WAT-004', 'category': 'Water Treatment', 'description': 'Scale inhibitor for RO membrane systems, prevents calcium and silica fouling.', 'unit': 'L', 'price_per_unit': 42.00, 'stock_quantity': 45, 'low_stock_threshold': 5},
    {'name': 'Activated Carbon Granular', 'sku': 'WAT-005', 'category': 'Water Treatment', 'description': 'Coconut shell activated carbon for odor removal, dechlorination, and organic contaminant adsorption.', 'unit': 'kg', 'price_per_unit': 6.20, 'stock_quantity': 3, 'low_stock_threshold': 50},
    {'name': 'pH Reducer (Sodium Bisulfate)', 'sku': 'WAT-006', 'category': 'Water Treatment', 'description': 'Dry acid granules for safe pH reduction in pools, cooling towers, and process water.', 'unit': 'kg', 'price_per_unit': 5.10, 'stock_quantity': 400, 'low_stock_threshold': 40},

    # Lubricants & Oils (6)
    {'name': 'Soluble Cutting Oil', 'sku': 'LUB-001', 'category': 'Lubricants & Oils', 'description': 'Mineral oil-based cutting fluid concentrate for turning, milling, and drilling operations.', 'unit': 'L', 'price_per_unit': 14.50, 'stock_quantity': 250, 'low_stock_threshold': 30},
    {'name': 'Hydraulic Oil ISO 46', 'sku': 'LUB-002', 'category': 'Lubricants & Oils', 'description': 'Premium anti-wear hydraulic oil for industrial hydraulic systems operating under moderate conditions.', 'unit': 'L', 'price_per_unit': 8.90, 'stock_quantity': 500, 'low_stock_threshold': 50},
    {'name': 'Synthetic Gear Oil 220', 'sku': 'LUB-003', 'category': 'Lubricants & Oils', 'description': 'PAO-based synthetic gear lubricant for heavy-duty enclosed gear drives and reducers.', 'unit': 'L', 'price_per_unit': 24.50, 'stock_quantity': 100, 'low_stock_threshold': 12},
    {'name': 'Food-Grade Chain Lubricant', 'sku': 'LUB-004', 'category': 'Lubricants & Oils', 'description': 'NSF H1 registered chain oil for food and beverage processing conveyor chains.', 'unit': 'L', 'price_per_unit': 32.00, 'stock_quantity': 70, 'low_stock_threshold': 8},
    {'name': 'Multipurpose Lithium Grease', 'sku': 'LUB-005', 'category': 'Lubricants & Oils', 'description': 'NLGI Grade 2 lithium-based grease for bearings, chassis, and general-purpose lubrication.', 'unit': 'kg', 'price_per_unit': 7.80, 'stock_quantity': 300, 'low_stock_threshold': 30},
    {'name': 'Rust Preventive Oil', 'sku': 'LUB-006', 'category': 'Lubricants & Oils', 'description': 'Thin-film rust preventive oil for long-term indoor storage protection of machined metal parts.', 'unit': 'L', 'price_per_unit': 13.20, 'stock_quantity': 8, 'low_stock_threshold': 20},
]


class Command(BaseCommand):
    help = 'Seed categories and products with realistic industrial chemical data'

    def handle(self, *args, **options):
        # Categories
        cat_map = {}
        for cat_data in CATEGORIES:
            cat, created = Category.objects.get_or_create(
                name=cat_data['name'],
                defaults={'description': cat_data['description']},
            )
            cat_map[cat.name] = cat
            status = 'Created' if created else 'Exists'
            self.stdout.write(f'  {status}: {cat.name}')

        self.stdout.write(self.style.SUCCESS(f'\n✓ {len(CATEGORIES)} categories ready'))

        # Products
        created_count = 0
        for prod_data in PRODUCTS:
            category = cat_map[prod_data.pop('category')]
            _, created = Product.objects.get_or_create(
                sku=prod_data['sku'],
                defaults={**prod_data, 'category': category},
            )
            if created:
                created_count += 1

        self.stdout.write(self.style.SUCCESS(f'✓ {created_count} products created ({len(PRODUCTS)} total)'))
