# Salih Bağcı | Yapay Zekâ Destekli İçerik Üretimi
## Kampanya fikri
FleetMind, altı mobil robotun görevlerini gösteren bir depo simülasyonudur. Kampanya, robotik öğrencilerini bir geçidi kapatıp rota değişimini gözlemlemeye çağırır. Başarı ölçütü olarak demo bağlantısına tıklanma oranı ve kaydetme sayısı izlenebilir. Henüz yayın ve ölçüm yapılmadı.

## Üretim süreci
Önce ürün bilgileri, hedef kitle ve üç özellik belirlendi. Metinler yapay zekâ desteğiyle hazırlandı. Programdaki SYSTEM değişkeni yerel model talimatını, campaign.json örnek metinleri içerir. Takvim üç özellik ve on anlatım biçimiyle oluşturulur. Yerel model için yanıt şeması kontrol edilir. Bu kontrol ürün iddialarının doğruluğunu tek başına garanti etmez.

## Görsel kararlar
Grafit gövde, limon yeşili kapak ve beton depo zeminini tarif eden bir görsel üretim komutuyla temsili robot hazırlandı. Tipografi ayrı bir katmanda eklendi. İkinci görsel görev sırasını örnekliyor. Üçüncü görselde gerçek simülasyon ekranı kullanıldı. 1080 × 1350 piksel üç görsel (bir WebP ve iki PNG), ilgili Instagram metinleriyle sırayla eşleşir.

## Sunum
Hazır kampanyayı aç. Sosyal medya ve video metinlerini karşılaştır. Takvimi CSV indir. Marka adını değiştirip şablonla üret. Yerel model kuruluysa aynı girdiyi Ollama ile karşılaştır. Kamera çekimleri, ses kaydı ve video montajı bu sürümün kapsamı dışındadır.

## Sürüm 2.0 | Kaynaklı kampanya deneyi
1. FleetMind-Kampanya.pdf dosyasını kaynak seçin. Bu dosya uygulamayı sınamak için örnek bir kampanyadır. Bağımsız ürün doğrulaması sağlamaz.
2. Ollama üzerinden qwen3.5:9b ve Türkçe seçin. Üretim tamamlanınca Kaynaklar sekmesinde en ilgili üç metin parçasını inceleyin.
3. Sosyal medya sekmesinde yalnızca bir açıklamayı yenileyin. Geçmiş üzerinden önceki sürümle karşılaştırın.
4. Kontrol ekranında sayı ve çağrı denetimini inceleyin. İddiaları kaynak sayfalarıyla elle doğrulayın.
5. Görsel üretimi için yerel ComfyUI ve SD 1.5 modeli gerekir. PDF araması TF-IDF ile sözcük eşleşmesine dayanır. Taranmış kataloglarda OCR gerekir.
