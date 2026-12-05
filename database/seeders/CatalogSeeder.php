<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Domains\Catalogs\Models\BusinessCategory;
use App\Domains\Catalogs\Models\Commune;
use App\Domains\Catalogs\Models\Country;
use App\Domains\Catalogs\Models\Currency;
use App\Domains\Catalogs\Models\Wilaya;
use Illuminate\Database\Seeder;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $algeria = Country::query()->updateOrCreate(
            ['iso2' => 'DZ'],
            [
                'iso3' => 'DZA',
                'name_en' => 'Algeria',
                'name_fr' => 'Algérie',
                'name_ar' => 'الجزائر',
                'phone_code' => '+213',
                'is_active' => true,
            ],
        );

        Currency::query()->updateOrCreate(
            ['code' => 'DZD'],
            [
                'name_en' => 'Algerian Dinar',
                'name_fr' => 'Dinar algérien',
                'name_ar' => 'دينار جزائري',
                'symbol' => 'د.ج',
                'minor_units' => 2,
                'is_active' => true,
            ],
        );

        /** @var list<array{0: string, 1: string, 2: string}> $wilayas */
        $wilayas = [
            ['01', 'Adrar', 'أدرار'],
            ['02', 'Chlef', 'الشلف'],
            ['03', 'Laghouat', 'الأغواط'],
            ['04', 'Oum El Bouaghi', 'أم البواقي'],
            ['05', 'Batna', 'باتنة'],
            ['06', 'Béjaïa', 'بجاية'],
            ['07', 'Biskra', 'بسكرة'],
            ['08', 'Béchar', 'بشار'],
            ['09', 'Blida', 'البليدة'],
            ['10', 'Bouira', 'البويرة'],
            ['11', 'Tamanrasset', 'تمنراست'],
            ['12', 'Tébessa', 'تبسة'],
            ['13', 'Tlemcen', 'تلمسان'],
            ['14', 'Tiaret', 'تيارت'],
            ['15', 'Tizi Ouzou', 'تيزي وزو'],
            ['16', 'Alger', 'الجزائر'],
            ['17', 'Djelfa', 'الجلفة'],
            ['18', 'Jijel', 'جيجل'],
            ['19', 'Sétif', 'سطيف'],
            ['20', 'Saïda', 'سعيدة'],
            ['21', 'Skikda', 'سكيكدة'],
            ['22', 'Sidi Bel Abbès', 'سيدي بلعباس'],
            ['23', 'Annaba', 'عنابة'],
            ['24', 'Guelma', 'قالمة'],
            ['25', 'Constantine', 'قسنطينة'],
            ['26', 'Médéa', 'المدية'],
            ['27', 'Mostaganem', 'مستغانم'],
            ['28', "M'Sila", 'المسيلة'],
            ['29', 'Mascara', 'معسكر'],
            ['30', 'Ouargla', 'ورقلة'],
            ['31', 'Oran', 'وهران'],
            ['32', 'El Bayadh', 'البيض'],
            ['33', 'Illizi', 'إليزي'],
            ['34', 'Bordj Bou Arréridj', 'برج بوعريريج'],
            ['35', 'Boumerdès', 'بومرداس'],
            ['36', 'El Tarf', 'الطارف'],
            ['37', 'Tindouf', 'تندوف'],
            ['38', 'Tissemsilt', 'تيسمسيلت'],
            ['39', 'El Oued', 'الوادي'],
            ['40', 'Khenchela', 'خنشلة'],
            ['41', 'Souk Ahras', 'سوق أهراس'],
            ['42', 'Tipaza', 'تيبازة'],
            ['43', 'Mila', 'ميلة'],
            ['44', 'Aïn Defla', 'عين الدفلى'],
            ['45', 'Naâma', 'النعامة'],
            ['46', 'Aïn Témouchent', 'عين تموشنت'],
            ['47', 'Ghardaïa', 'غرداية'],
            ['48', 'Relizane', 'غليزان'],
            ['49', 'Timimoun', 'تيميمون'],
            ['50', 'Bordj Badji Mokhtar', 'برج باجي مختار'],
            ['51', 'Ouled Djellal', 'أولاد جلال'],
            ['52', 'Béni Abbès', 'بني عباس'],
            ['53', 'In Salah', 'عين صالح'],
            ['54', 'In Guezzam', 'عين قزام'],
            ['55', 'Touggourt', 'تقرت'],
            ['56', 'Djanet', 'جانت'],
            ['57', "El M'Ghair", 'المغير'],
            ['58', 'El Meniaa', 'المنيعة'],
        ];

        $wilayaMap = [];
        foreach ($wilayas as [$code, $nameFr, $nameAr]) {
            $wilaya = Wilaya::query()->updateOrCreate(
                ['country_id' => $algeria->id, 'code' => $code],
                [
                    'name_en' => $code === '16' ? 'Algiers' : $nameFr,
                    'name_fr' => $nameFr,
                    'name_ar' => $nameAr,
                    'is_active' => true,
                ],
            );
            $wilayaMap[$code] = $wilaya->id;
        }

        /** @var array<string, list<array{0: string, 1: string}>> $sampleCommunes */
        $sampleCommunes = [
            '16' => [
                ['Alger Centre', 'الجزائر الوسطى'],
                ['Bab El Oued', 'باب الوادي'],
                ['Hydra', 'حيدرة'],
                ['Bir Mourad Raïs', 'بئر مراد رايس'],
                ['Bab Ezzouar', 'باب الزوار'],
                ['Chéraga', 'الشراقة'],
                ['Kouba', 'القبة'],
            ],
            '31' => [
                ['Oran', 'وهران'],
                ['Bir El Djir', 'بئر الجير'],
                ['Es Sénia', 'السانية'],
            ],
            '25' => [
                ['Constantine', 'قسنطينة'],
                ['El Khroub', 'الخروب'],
                ['Didouche Mourad', 'ديدوش مراد'],
            ],
            '19' => [
                ['Sétif', 'سطيف'],
                ['El Eulma', 'العلمة'],
            ],
            '09' => [
                ['Blida', 'البليدة'],
                ['Boufarik', 'بوفاريك'],
            ],
        ];

        foreach ($sampleCommunes as $wilayaCode => $communes) {
            if (! isset($wilayaMap[$wilayaCode])) {
                continue;
            }
            foreach ($communes as [$nameFr, $nameAr]) {
                Commune::query()->updateOrCreate(
                    ['wilaya_id' => $wilayaMap[$wilayaCode], 'name_fr' => $nameFr],
                    [
                        'name_en' => $nameFr,
                        'name_ar' => $nameAr,
                        'is_active' => true,
                    ],
                );
            }
        }

        /** @var list<array{0: string, 1: string, 2: string, 3: string}> $categories */
        $categories = [
            ['manufacturing', 'Manufacturing', 'Fabrication & Industrie', 'التصنيع والصناعة'],
            ['wholesale', 'Wholesale & Distribution', 'Gros & Distribution', 'البيع بالجملة والتوزيع'],
            ['ecommerce', 'E-commerce Merchant', 'E-commerce', 'التجارة الإلكترونية'],
            ['retail', 'Retail & Physical Shop', 'Commerce de détail', 'التجارة بالتجزئة'],
            ['fashion-apparel', 'Fashion & Apparel', 'Mode & Vêtements', 'الأزياء والملابس'],
            ['electronics', 'Electronics & Tech', 'Électronique & High-Tech', 'الإلكترونيات والتقنية'],
            ['beauty-cosmetics', 'Beauty & Cosmetics', 'Beauté & Cosmétiques', 'التجميل والعناية'],
            ['home-living', 'Home & Living', 'Maison & Décoration', 'المنزل والديكور'],
            ['agency-services', 'Agency & Services', 'Agence & Services', 'الوكالات والخدمات'],
        ];

        foreach ($categories as $index => [$slug, $nameEn, $nameFr, $nameAr]) {
            BusinessCategory::query()->updateOrCreate(
                ['slug' => $slug],
                [
                    'name_en' => $nameEn,
                    'name_fr' => $nameFr,
                    'name_ar' => $nameAr,
                    'sort_order' => ($index + 1) * 10,
                    'is_active' => true,
                ],
            );
        }
    }
}
