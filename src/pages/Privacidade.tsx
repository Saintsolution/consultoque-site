import { HeaderVisual } from '../components/HeaderVisual';
import { Footer } from '../components/Footer';

export function Privacidade() {
  return (
    <div className="min-h-screen bg-white text-slate-800">
      <HeaderVisual />
      <main className="max-w-4xl mx-auto px-4 py-20">
        <h1 className="text-3xl font-black mb-8">Política de Privacidade</h1>
        <div id="preferencias-privacidade" className="mb-8" />
        <div className="prose prose-blue max-w-none space-y-6">
          <p>A <strong>CONSULTOQUE (SESSP)</strong> valoriza a sua privacidade. Esta política descreve como tratamos seus dados.</p>
          
          <h2 className="text-xl font-bold">1. Coleta de Dados</h2>
          <p>Coletamos dados básicos (Nome, CPF, E-mail, Telefone) para processar sua adesão ao sistema de telemedicina e clube de vantagens.</p>

          <h2 className="text-xl font-bold">2. Tratamento de Dados de Saúde</h2>
          <p>A Consultoque não armazena prontuários médicos. Toda a parte clínica é operada pela <strong>Click Life Saúde</strong>, que garante o sigilo médico conforme a Lei Federal nº 13.989/2020.</p>

          <h2 className="text-xl font-bold">3. Uso para Marketing</h2>
          <p>Nesta página, você pode autorizar ou recusar a análise de navegação e alterar sua escolha a qualquer momento. A escolha é guardada por até 180 dias.</p>
          <p>Com sua autorização, Google Tag Manager e Google Analytics registram visitas, campanhas e interações comerciais. Os eventos usam identificadores fixos de páginas, ofertas e botões. CPF, e-mail, telefone, informações médicas, dados dos formulários e códigos de indicação ficam fora da medição. A publicidade permanece desativada.</p>
          <p>Os vídeos externos da Wistia usam o modo de privacidade do player, que limita a medição da Wistia a dados agregados e anônimos. O componente Hotmart permanece independente dessas preferências e pode realizar conexões com seu fornecedor. As preferências de medição não alteram os mecanismos de acesso, contratação ou indicação de colaboradores.</p>

          <h2 className="text-xl font-bold">4. Seus Direitos</h2>
          <p>Você pode solicitar a exclusão ou correção dos seus dados a qualquer momento através do e-mail <strong>consultoque@gmail.com</strong>.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
