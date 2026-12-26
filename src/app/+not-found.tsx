import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BrandLockup } from '@/components/BrandMark';
import { Screen } from '@/components/Screen';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';

export default function NotFoundScreen() {
  const router = useRouter();

  return (
    <Screen>
      <View style={styles.header}>
        <BrandLockup size={32} />
      </View>
      <View style={styles.body}>
        <AppText variant="display" align="center" style={{ fontSize: 56, lineHeight: 62 }}>
          404
        </AppText>
        <EmptyState
          icon="map-marker-question-outline"
          title="Página não encontrada"
          description="O endereço que você abriu não existe no Evolua. Volte para a tela inicial e continue de onde parou."
        />
        <AppButton
          title="Voltar ao início"
          icon="home-variant-outline"
          onPress={() => router.replace('/')}
          style={{ alignSelf: 'center' }}
          testID="not-found-home"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 60,
  },
});
