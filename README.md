# Fotoğraf ve başvuru takibi

Kontrol ekranında Fotoğraf Ekle ile kamera veya galeriden tek görsel seçin. Ürün ve fiyatı elle doğrulayıp bildirimi kaydedin. Fotoğraf JPEG olarak cihazda saklanır, Gemini'ye iletilmez. Orijinali ayrıca saklayın. Denetim geçmişinde Dilekçe → Dilekçeyle başvuru hazırla üzerinden taslak oluşturunca fotoğrafın bağımsız kopyası başvuruya eklenir. Taslak ve kayıt fotoğrafları JSON yedeğinde bulunmaz.

Başvurularım sekmesi takip numarası kaydedilince Başvuruldu gösterir. İşleniyor ve diğer aşamalar HİM'den kontrol edilerek elle eklenir. Başvuru ve fotoğrafın resmî gönderimi HİM formunda tamamlanır. Farklı bir HTML dosyasında veya farklı bir adreste eski tarayıcı verileri görünmeyebilir.

# İZPA • API sürümü

Node.js 22.18 veya üstüyle çıkarılan klasörde `npm start` çalıştırıp http://127.0.0.1:4173/ adresini açın. Hazır derleme ve belediye bağlantısı için ek paket gerekmez.  Geliştirme için `npm install`, `npm run build`, `npm test`, Android Studio için `npm run android` kullanın.

## Veri bağlantısı

Kaynaklar İzmir Büyükşehir Belediyesi Açık Veri Portalı’ndaki [sebze ve meyve](https://acikveri.bizizmir.com/tr/dataset/sebze-ve-meyve-hal-fiyatlari), [balık](https://acikveri.bizizmir.com/tr/dataset/balik-hal-fiyatlari) ve [semt pazarları](https://acikveri.bizizmir.com/tr/dataset/semt-pazar-yerleri) servisleridir. Başlangıç fiyat ve takvim kaynakları Ayarlar altında bulunur. Uygulama bağımsızdır.

Web sunucusunda /izmir-api/ yolunu scripts/proxy.mjs üzerinden sunun. npm start ile Vite bunu yapar. Yalnızca dist klasörünü statik olarak yayımlamak yeterli olmaz. PWA için HTTPS kullanın. Android sürümünde CapacitorHttp etkinleştirilir. Tek dosyalık HTML doğrudan belediyeye bağlanır. Tarayıcı erişimi kısıtlarsa npm start kullanın. Uygulama açıldığında, ağa dönüldüğünde ve açıkken saatte bir güncelleme denenir. Boş bültenlerde son 7 gün kontrol edilir. Erişim kesildiğinde eldeki liste korunur. Geçmiş fiyatlar ve kayıtlar gözlem anındaki bülteni korur. Canlı API ve Android bu ortamda doğrulanamadı.

## Başvuru

Denetim → Şikâyetlerim üzerinden yeni taslak oluşturun veya bir kaydın Dilekçe ekranını açın. Metni doğrulayıp kopyalayın. [HİM](https://www.bizizmir.com/tr/Him/YeniBasvuru) formunda gönderimi tamamlayın. Takip numarasını saklayın. [Sorgulama](https://www.bizizmir.com/tr/Him/BasvuruSorgula) sayfasında görünen aşamayı ve cevabı yerel geçmişe ekleyin. Uygulama kurumu temsil etmez. Resmî durum veya yanıt senkronizasyonu için kurumun yetkilendirdiği servis gerekir. Şikâyetler yalnızca cihazdaki tarayıcıda tutulur, dışa aktarılan fiyat yedeğine veya Gemini’ye gönderilmez. Bu nedenle resmî belgelerinizi ayrıca saklayın. Cihazdan silmek belediyedeki başvuruyu geri çekmez.

