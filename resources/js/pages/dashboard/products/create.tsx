import ProductFormPage, {
    type ProductFormProps,
} from '@/pages/dashboard/products/form';
import { dashboard } from '@/routes';
import { create, index } from '@/routes/dashboard/products';

export default function ProductCreate(props: ProductFormProps) {
    return <ProductFormPage {...props} product={null} />;
}

ProductCreate.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Products', href: index() },
        { title: 'Create Product', href: create() },
    ],
};
