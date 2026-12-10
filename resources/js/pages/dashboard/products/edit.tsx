import ProductFormPage, {
    type ProductFormProps,
} from '@/pages/dashboard/products/form';
import { dashboard } from '@/routes';
import { index } from '@/routes/dashboard/products';

export default function ProductEdit(props: ProductFormProps) {
    return <ProductFormPage {...props} />;
}

ProductEdit.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Products', href: index() },
        { title: 'Edit Product', href: '#' },
    ],
};
