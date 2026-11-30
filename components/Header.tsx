import { useGetNotificationInCRM } from "../hooks/useGetQuerryHRM";
import { CommonActions, useNavigation } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { color } from "../const/color";
import CustomText from "../myComponents/CustomText/CustomText";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  AntDesign,
  Feather,
  FontAwesome,
  MaterialIcons,
} from "@expo/vector-icons";
import MenuModal from "./Dashboard/MenuModal";
import { useDispatch, useSelector } from "react-redux";
import { selectUser } from "../redux/userSlice";
import { logOut } from "../services/authApi/auth";
import { removeItemValue } from "../hooks/useAsyncStorage";
import { onLogOutEmpty } from "../redux/action";
import Animated, {
  FadeInDown,
  FadeOutUp,
  FadeIn,
  FadeOut,
  SlideInLeft,
  SlideOutLeft,
  BounceIn,
  BounceOut,
  ZoomIn,
  ZoomOut,
} from "react-native-reanimated";
import { useQueryClient } from "@tanstack/react-query";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const AnimatedTouchableOpacity =
  Animated.createAnimatedComponent(TouchableOpacity);
const AnimatedView = Animated.createAnimatedComponent(View);

interface HeaderProps {
  title: string;
  onBack?: () => void;
  showBackIcon?: boolean;
  showActions?: boolean;
  onPressSearch?: () => void;
  onPressFilter?: () => void;
  onPressAdd?: () => void;
  isWithAnimation?: boolean;
  totalCount?: number;
  onCloseSearch?: () => void;
  moduleName?: string;
  rightSide?: React.ReactNode;
  showNotiIcon?: boolean;
  onSelectLeadType?: () => void;
  showSearch?: boolean;
  buttons?: {
    title?: string;
    onPress: () => void;
    style?: any;
    icon?: React.ReactNode;
  }[];
}

const Header: React.FC<HeaderProps> = ({
  title,
  onBack,
  showBackIcon = true,
  showActions = false,
  onPressSearch,
  onPressFilter,
  onPressAdd,
  onCloseSearch,
  isWithAnimation = false,
  totalCount = 0,
  moduleName,
  rightSide,
  showNotiIcon,
  onSelectLeadType,
  buttons,
  showSearch,
}) => {
  const { goBack, navigate } = useNavigation();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { user } = useSelector(selectUser);
  const { unreadCount: notificationUnreadCount } = useGetNotificationInCRM({ id: showNotiIcon && title !== "Notification" ? user?._id : undefined });
  const [menuVisible, setMenuVisible] = React.useState(false);
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(false);
  const navigation = useNavigation();

  const handleLogout = async () => {
    setIsLoading(true);
    try {
      await logOut(user?._id);
      await queryClient.clear();
      await removeItemValue("token");
      await removeItemValue("userDetail");
      await dispatch(onLogOutEmpty());
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: "Login" }],
        }),
      );
      setMenuVisible(false);
    } catch (error) {
      console.error("Error logging out:", error);
      setMenuVisible(false);
    } finally {
      setIsLoading(false);
    }
  };

  const showHeadrActionButtons =
    moduleName === "lead" ||
    moduleName === "meeting" ||
    moduleName === "rsvp" ||
    moduleName === "booking";

  return (
    <View style={{ backgroundColor: "#2452FA" }}>
      {/* ✅ Gradient fully covers StatusBar area */}
      <LinearGradient
        colors={["#2452FA", "#6CA8FF"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientBackground}
      >
        <StatusBar translucent backgroundColor="transparent" style="light" />
        <SafeAreaView
          edges={Platform.OS === "android" ? ["top", "left", "right"] : undefined}
          style={{ backgroundColor: "transparent" }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              // Android navigation-bar insets must not shrink the header row.
              marginBottom: Platform.OS === "android"
                ? 0
                : showHeadrActionButtons
                ? -30
                : insets?.bottom !== 0
                  ? -20
                  : insets.top - 8,
              ...(Platform.OS === "android" && { minHeight: 44, paddingBottom: 12 }),
              paddingHorizontal: 20,
            }}
          >
            <View style={[styles.container]}>
              {showBackIcon && (
                <AnimatedTouchableOpacity
                  entering={
                    isWithAnimation
                      ? FadeInDown.duration(300).delay(50)
                      : undefined
                  }
                  exiting={
                    isWithAnimation ? FadeOutUp.duration(200) : undefined
                  }
                  style={styles.backButton}
                  onPress={() => (onBack ? onBack() : goBack())}
                >
                  <Image
                    tintColor={color.white}
                    source={require("../assets/Backicon.png")}
                    style={{ width: 16, height: 16 }}
                  />
                </AnimatedTouchableOpacity>
              )}

              <AnimatedView
                style={{ flex: 1, minWidth: 0 }}
              // entering={
              //   isWithAnimation ? FadeIn.duration(300).delay(100) : undefined
              // }
              // exiting={isWithAnimation ? FadeOut.duration(200) : undefined}
              >
                <CustomText numberOfLines={1} ellipsizeMode="tail" style={styles.titleText}>{title}</CustomText>
                {totalCount > 0 && (
                  <CustomText
                    style={{
                      color: "rgb(234, 234, 234)",
                      fontSize: 13,
                    }}
                  >
                    Total : {totalCount}
                  </CustomText>
                )}
              </AnimatedView>
            </View>

            <View style={styles.iconWrapper}>
              {showActions && (
                <>
                  {!!onSelectLeadType && (
                    <AnimatedPressable
                      // entering={
                      //   isWithAnimation
                      //     ? FadeInDown.duration(300).delay(100)
                      //     : undefined
                      // }
                      // exiting={
                      //   isWithAnimation ? FadeOutUp.duration(200) : undefined
                      // }
                      onPress={onSelectLeadType}
                      style={styles.iconBtn}
                    >
                      <MaterialIcons
                        name="change-circle"
                        size={20}
                        color={color.white}
                      />
                    </AnimatedPressable>
                  )}
                  {onPressSearch && (
                    <AnimatedPressable
                      // entering={
                      //   isWithAnimation
                      //     ? ZoomIn.duration(300).delay(150)
                      //     : undefined
                      // }
                      // exiting={
                      //   isWithAnimation ? ZoomOut.duration(200) : undefined
                      // }
                      onPress={onPressSearch}
                      style={[
                        styles.iconBtn,
                        showSearch && { backgroundColor: "#fff" },
                      ]}
                    >
                      <Feather
                        name="search"
                        size={20}
                        color={showSearch ? color.mainTxtColor : "#fff"}
                      />
                    </AnimatedPressable>
                  )}

                  {onPressFilter && (
                    <AnimatedPressable
                      // entering={
                      //   isWithAnimation
                      //     ? ZoomIn.duration(300).delay(200)
                      //     : undefined
                      // }
                      // exiting={
                      //   isWithAnimation ? ZoomOut.duration(200) : undefined
                      // }
                      onPress={onPressFilter}
                      style={[
                        styles.iconBtn,
                        !!onCloseSearch && { backgroundColor: "#fff" },
                      ]}
                    >
                      {!!onCloseSearch && (
                        <AnimatedTouchableOpacity
                          style={{
                            position: "absolute",
                            top: -4,
                            right: -4,
                            borderRadius: 50,
                            backgroundColor: "#ffffff71",
                            zIndex: 12,
                            justifyContent: "center",
                            alignItems: "center",
                            borderWidth: 1,
                            borderColor: "#d8d8d8",
                          }}
                          onPress={!!onCloseSearch ? onCloseSearch : undefined}
                        >
                          <AntDesign
                            name="close"
                            size={10}
                            color={color.mainTxtColor}
                            style={{ padding: 2 }}
                          />
                        </AnimatedTouchableOpacity>
                      )}
                      <Feather
                        name="filter"
                        size={20}
                        color={!!onCloseSearch ? color.mainTxtColor : "#fff"}
                      />
                    </AnimatedPressable>
                  )}

                  {onPressAdd && (
                    <AnimatedPressable
                      // entering={
                      //   isWithAnimation
                      //     ? BounceIn.duration(400).delay(250)
                      //     : undefined
                      // }
                      // exiting={
                      //   isWithAnimation ? BounceOut.duration(300) : undefined
                      // }
                      onPress={onPressAdd}
                      style={[styles.iconBtn, { backgroundColor: "#fff" }]}
                    >
                      <Feather
                        name="plus"
                        size={20}
                        color={color.mainTxtColor}
                      />
                    </AnimatedPressable>
                  )}

                  {!!buttons?.length && (
                    <AnimatedView
                      style={{
                        flexDirection: "row",
                        gap: 10,
                        // marginBottom: -6,
                      }}
                      entering={
                        isWithAnimation
                          ? FadeInDown.duration(300).delay(200)
                          : undefined
                      }
                      exiting={
                        isWithAnimation ? FadeOutUp.duration(200) : undefined
                      }
                    >
                      {buttons.map((b, i) => (
                        <AnimatedTouchableOpacity
                          key={i}
                          style={[
                            {
                              backgroundColor: "#ffffff3d",
                              paddingHorizontal: 12,
                              paddingVertical: 12,
                              borderRadius: 10,
                              flexDirection: "row",
                              alignItems: "center",
                            },
                            b.style,
                          ]}
                          onPress={b.onPress}
                          entering={
                            isWithAnimation
                              ? FadeInDown.duration(300).delay(250 + i * 50)
                              : undefined
                          }
                          exiting={
                            isWithAnimation
                              ? FadeOutUp.duration(200)
                              : undefined
                          }
                        >
                          {!!b.icon && <View>{b.icon}</View>}
                          {!!b.title && (
                            <CustomText
                              style={{
                                color: "#fff",
                                marginLeft: b.icon ? 6 : 0,
                              }}
                            >
                              {b.title}
                            </CustomText>
                          )}
                        </AnimatedTouchableOpacity>
                      ))}
                    </AnimatedView>
                  )}
                </>
              )}

              {title !== "Notification" && showNotiIcon && (
                <AnimatedPressable
                  entering={
                    isWithAnimation
                      ? ZoomIn.duration(300).delay(300)
                      : undefined
                  }
                  exiting={isWithAnimation ? ZoomOut.duration(200) : undefined}
                  onPress={() => navigate("Notification")}
                  style={styles.iconBtn}
                >
                  {(notificationUnreadCount ?? 0) > 0 && <View style={styles.iconBadge} />}
                  <Feather name="bell" size={20} color="#fff" />
                </AnimatedPressable>
              )}

              {/* <AnimatedPressable
                entering={
                  isWithAnimation ? ZoomIn.duration(300).delay(350) : undefined
                }
                exiting={isWithAnimation ? ZoomOut.duration(200) : undefined}
                onPress={() => setMenuVisible(true)}
                style={styles.iconBtn}
              >
                <Feather name="menu" size={20} color="#fff" />
              </AnimatedPressable> */}

              {!!rightSide && rightSide}
            </View>
          </View>

          <MenuModal
            visible={menuVisible}
            onClose={() => setMenuVisible(false)}
            navigate={navigate}
            handleLogout={handleLogout}
            logoutLoading={isLoading}
          />
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  gradientBackground: {
    width: "100%",
    paddingTop: Platform.OS === "ios" ? 12 : 12,
  },
  container: {
    flex: 1,
    minWidth: 0,
    marginRight: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backButton: {
    flexShrink: 0,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 12,
    padding: 8,
    borderColor: "#ffffff29",
    borderWidth: 2,
  },
  titleText: {
    color: "#FFFFFF",
    fontSize: 20,
  },
  iconWrapper: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    position: "relative",
    padding: 8,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderColor: "#ffffff29",
    borderWidth: 2,
  },
  iconBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#FF3B30",
  },
});

export default Header;
