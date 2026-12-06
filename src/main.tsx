import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { MeasurementBoundary } from './measurement/MeasurementBoundary';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <MeasurementBoundary><App /></MeasurementBoundary>
  </BrowserRouter>
);
