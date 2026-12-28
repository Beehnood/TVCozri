import { MainLayout } from '../layouts/MainLayout';
import Collections from '../components/Collections';


export const Collection = () => {
  console.log('Home rendering');
  return (
    <MainLayout>
      <h1 className="sr-only">Collection de films par genre</h1>
      <Collections/>
    </MainLayout>
  );
};